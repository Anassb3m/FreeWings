<?php

namespace App\Http\Controllers;

use App\Http\Resources\BookingResource;
use App\Mail\BookingPaymentStatusUpdated;
use App\Models\Booking;
use App\Models\PaymentEvent;
use App\Services\CmiPaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class CmiPaymentController extends Controller
{
    public function __construct(private readonly CmiPaymentService $cmi) {}

    public function checkout(Request $request, string $id): JsonResponse
    {
        $booking = Booking::with(['bookable', 'user'])->findOrFail($id);

        if ($booking->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($booking->status !== Booking::STATUS_CONFIRMED || $booking->payment_status !== Booking::PAYMENT_UNPAID) {
            return response()->json(['message' => 'Only confirmed unpaid bookings can be paid online.'], 409);
        }

        if ((float) $booking->total_price <= 0) {
            return response()->json(['message' => 'This booking does not require online payment.'], 409);
        }

        if (! $this->cmi->configured()) {
            return response()->json(['message' => 'CMI payment gateway is not configured.'], 503);
        }

        return DB::transaction(function () use ($booking) {
            $booking = Booking::with(['bookable', 'user'])->lockForUpdate()->findOrFail($booking->id);
            $payload = $this->cmi->checkoutPayload($booking);

            $booking->update([
                'payment_provider' => PaymentEvent::PROVIDER_CMI,
                'payment_order_id' => $payload['order_id'],
                'payment_gateway_status' => 'checkout_created',
                'meta' => $booking->appendLifecycleEvent('cmi_checkout_created', [
                    'payment_provider' => PaymentEvent::PROVIDER_CMI,
                    'payment_order_id' => $payload['order_id'],
                ]),
            ]);

            return response()->json([
                'gateway_url' => $payload['gateway_url'],
                'method' => $payload['method'],
                'fields' => $payload['fields'],
                'booking' => new BookingResource($booking->fresh()->load(['bookable', 'user'])),
            ]);
        });
    }

    public function status(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_id' => ['required_without:booking_id', 'nullable', 'string', 'max:120'],
            'booking_id' => ['required_without:order_id', 'nullable', 'uuid'],
        ]);

        $booking = Booking::query()
            ->with(['bookable', 'user'])
            ->where('user_id', $request->user()->id)
            ->when($validated['booking_id'] ?? null, fn ($query, $bookingId) => $query->whereKey($bookingId))
            ->when($validated['order_id'] ?? null, fn ($query, $orderId) => $query->where('payment_order_id', $orderId))
            ->firstOrFail();

        $latestEvent = PaymentEvent::query()
            ->where('provider', PaymentEvent::PROVIDER_CMI)
            ->where('booking_id', $booking->id)
            ->latest('received_at')
            ->latest()
            ->first();

        return response()->json([
            'booking' => new BookingResource($booking),
            'payment' => [
                'provider' => PaymentEvent::PROVIDER_CMI,
                'order_id' => $booking->payment_order_id,
                'status' => $booking->payment_status,
                'gateway_status' => $booking->payment_gateway_status,
                'reference' => $booking->payment_reference,
                'authorization_code' => $booking->payment_authorization_code,
                'latest_event_status' => $latestEvent?->status,
                'latest_event_type' => $latestEvent?->event_type,
                'latest_event_received_at' => $latestEvent?->received_at?->toISOString(),
                'paid_at' => $booking->paid_at?->toISOString(),
                'refunded_at' => $booking->refunded_at?->toISOString(),
            ],
        ]);
    }

    public function configuration(): JsonResponse
    {
        return response()->json($this->cmi->configurationReport());
    }

    public function certificationPayload(Request $request): JsonResponse
    {
        if (! $this->certificationFixturesAllowed()) {
            return response()->json(['message' => 'CMI certification fixtures are disabled.'], 403);
        }

        $validated = $request->validate([
            'booking_id' => ['required', 'uuid'],
            'scenario' => ['sometimes', 'string', 'in:approved,declined,authentication_failed'],
            'amount' => ['sometimes', 'numeric', 'min:1', 'max:999999'],
        ]);

        $booking = Booking::with(['bookable', 'user'])->findOrFail($validated['booking_id']);
        $payload = $this->cmi->certificationCallbackPayload(
            $booking,
            $validated['scenario'] ?? 'approved',
            isset($validated['amount']) ? (float) $validated['amount'] : null
        );

        return response()->json([
            'environment' => $this->cmi->environment(),
            'scenario' => $validated['scenario'] ?? 'approved',
            'callback_url' => config('services.cmi.callback_url'),
            'payload' => $payload,
            'notes' => [
                'Use this only in local/staging certification mode.',
                'The payload is signed with the configured CMI_STORE_KEY.',
                'Never enable CMI_CERTIFICATION_ENABLED in production.',
            ],
        ]);
    }

    public function certificationReplay(Request $request): JsonResponse
    {
        if (! $this->certificationFixturesAllowed()) {
            return response()->json(['message' => 'CMI certification replay is disabled.'], 403);
        }

        $validated = $request->validate([
            'booking_id' => ['required', 'uuid'],
            'scenario' => ['sometimes', 'string', 'in:approved,declined,authentication_failed'],
            'amount' => ['sometimes', 'numeric', 'min:1', 'max:999999'],
        ]);

        $booking = Booking::with(['bookable', 'user'])->findOrFail($validated['booking_id']);
        $payload = $this->cmi->certificationCallbackPayload(
            $booking,
            $validated['scenario'] ?? 'approved',
            isset($validated['amount']) ? (float) $validated['amount'] : null
        );
        $gatewayResponse = $this->processCallbackPayload($payload);
        $event = PaymentEvent::query()
            ->where('provider', PaymentEvent::PROVIDER_CMI)
            ->where('event_id', $this->cmi->eventId($payload))
            ->first();

        return response()->json([
            'message' => 'CMI certification replay processed.',
            'environment' => $this->cmi->environment(),
            'scenario' => $validated['scenario'] ?? 'approved',
            'gateway_result' => [
                'status_code' => $gatewayResponse->getStatusCode(),
                'body' => $gatewayResponse->getContent(),
            ],
            'payload' => $payload,
            'booking' => new BookingResource($booking->fresh()->load(['bookable', 'user'])),
            'event' => $event ? [
                'event_id' => $event->event_id,
                'status' => $event->status,
                'event_type' => $event->event_type,
                'processed_at' => $event->processed_at?->toISOString(),
            ] : null,
        ]);
    }

    public function callback(Request $request)
    {
        Log::info('CMI payment callback received', ['payload' => $request->all()]);

        return $this->processCallbackPayload($request->all());
    }

    private function processCallbackPayload(array $payload): Response
    {
        if (! $this->cmi->verifyCallback($payload)) {
            PaymentEvent::firstOrCreate(
                [
                    'provider' => PaymentEvent::PROVIDER_CMI,
                    'event_id' => 'invalid-'.hash('sha256', json_encode($payload)),
                ],
                [
                    'event_type' => 'invalid_signature',
                    'status' => PaymentEvent::STATUS_FAILED,
                    'payload' => $this->safePayload($payload),
                    'processed_at' => now(),
                ]
            );

            return response('INVALID_HASH', 400);
        }

        $eventId = $this->cmi->eventId($payload);
        $orderId = $this->cmi->orderId($payload);
        $event = PaymentEvent::firstOrCreate(
            [
                'provider' => PaymentEvent::PROVIDER_CMI,
                'event_id' => $eventId,
            ],
            [
                'event_type' => (string) ($payload['Response'] ?? $payload['ProcReturnCode'] ?? 'cmi_callback'),
                'status' => PaymentEvent::STATUS_RECEIVED,
                'payload' => $this->safePayload($payload),
                'received_at' => now(),
            ]
        );

        if (! $event->wasRecentlyCreated) {
            return response('OK', 200);
        }

        return DB::transaction(function () use ($event, $payload, $orderId) {
            $booking = $orderId
                ? Booking::where('payment_order_id', $orderId)->lockForUpdate()->first()
                : null;

            if (! $booking) {
                $event->update([
                    'status' => PaymentEvent::STATUS_IGNORED,
                    'processed_at' => now(),
                ]);

                return response('UNKNOWN_ORDER', 202);
            }

            $event->update(['booking_id' => $booking->id]);

            if (! $this->amountMatches($booking, $payload)) {
                $event->update([
                    'status' => PaymentEvent::STATUS_FAILED,
                    'processed_at' => now(),
                ]);

                return response('AMOUNT_MISMATCH', 409);
            }

            if (! $this->cmi->isSuccessfulPayment($payload)) {
                $booking->update([
                    'payment_provider' => PaymentEvent::PROVIDER_CMI,
                    'payment_gateway_status' => strtolower((string) ($payload['Response'] ?? $payload['ProcReturnCode'] ?? 'declined')),
                    'meta' => $booking->appendLifecycleEvent('cmi_payment_declined', [
                        'payment_order_id' => $orderId,
                        'proc_return_code' => $payload['ProcReturnCode'] ?? null,
                        'response' => $payload['Response'] ?? null,
                        'md_status' => $payload['mdStatus'] ?? null,
                    ]),
                ]);
                $event->update([
                    'status' => PaymentEvent::STATUS_PROCESSED,
                    'processed_at' => now(),
                ]);

                return response('OK', 200);
            }

            if ($booking->payment_status === Booking::PAYMENT_PAID) {
                $event->update([
                    'status' => PaymentEvent::STATUS_IGNORED,
                    'processed_at' => now(),
                ]);

                return response('OK', 200);
            }

            if ($booking->status !== Booking::STATUS_CONFIRMED || $booking->payment_status !== Booking::PAYMENT_UNPAID) {
                $event->update([
                    'status' => PaymentEvent::STATUS_FAILED,
                    'processed_at' => now(),
                ]);

                return response('INVALID_BOOKING_STATE', 409);
            }

            $booking->update([
                'payment_provider' => PaymentEvent::PROVIDER_CMI,
                'payment_status' => Booking::PAYMENT_PAID,
                'payment_reference' => $this->cmi->paymentReference($payload),
                'payment_gateway_status' => 'approved',
                'payment_authorization_code' => $this->cmi->authorizationCode($payload),
                'paid_at' => now(),
                'meta' => $booking->appendLifecycleEvent('cmi_payment_paid', [
                    'payment_order_id' => $orderId,
                    'payment_reference' => $this->cmi->paymentReference($payload),
                    'authorization_code' => $this->cmi->authorizationCode($payload),
                    'proc_return_code' => $payload['ProcReturnCode'] ?? null,
                    'md_status' => $payload['mdStatus'] ?? null,
                ]),
            ]);
            $event->update([
                'status' => PaymentEvent::STATUS_PROCESSED,
                'processed_at' => now(),
            ]);
            $this->queuePaymentStatusNotification($booking);

            return response('OK', 200);
        });
    }

    private function certificationFixturesAllowed(): bool
    {
        if ($this->cmi->environment() === 'production') {
            return false;
        }

        return $this->cmi->environment() === 'mock' || $this->cmi->certificationEnabled();
    }

    private function amountMatches(Booking $booking, array $payload): bool
    {
        if (! isset($payload['amount'])) {
            return true;
        }

        return hash_equals(
            $this->cmi->formatAmount((float) $booking->total_price),
            $this->cmi->formatAmount((float) $payload['amount'])
        );
    }

    private function safePayload(array $payload): array
    {
        unset(
            $payload['HASH'],
            $payload['hash'],
            $payload['cardnumber'],
            $payload['card_number'],
            $payload['card_holder'],
            $payload['cardNumber'],
            $payload['pan'],
            $payload['expiry_month'],
            $payload['expiry_year'],
            $payload['cv2'],
            $payload['cvv'],
            $payload['cvc'],
            $payload['secure_code'],
            $payload['otp'],
            $payload['three_ds_code']
        );

        return $payload;
    }

    public function mockGateway(Request $request)
    {
        if ($this->cmi->environment() !== 'mock') {
            return response('Mock gateway disabled.', 403);
        }

        $amount = $request->input('amount');
        $oid = $request->input('oid');
        $callbackUrl = $request->input('callbackUrl');
        $okUrl = $request->input('okUrl');
        $failUrl = $request->input('failUrl');
        $action = $request->input('mock_action');

        if (! $amount || ! $oid || ! $callbackUrl || ! $okUrl || ! $failUrl) {
            return response('Missing required fields for mock gateway.', 400);
        }

        $booking = Booking::where('payment_order_id', $oid)->first();
        if (! $booking) {
            return response('Mock gateway: Booking not found.', 404);
        }

        $formErrors = [];

        if ($action === 'cancel') {
            $scenario = 'cancelled';
            $payload = $this->cmi->certificationCallbackPayload($booking, $scenario, (float) $amount);
            $gatewayResponse = $this->processCallbackPayload($payload);

            return redirect()->to($this->appendReturnContext($failUrl, [
                'oid' => $oid,
                'booking_id' => $booking->id,
                'virtual_result' => $scenario,
                'callback_status' => $gatewayResponse->getStatusCode(),
            ]));
        }

        if (in_array($action, ['pay', 'approve', 'decline'], true)) {
            $formErrors = $this->mockCardCredentialErrors($request);

            if ($formErrors === []) {
                $scenario = $action === 'decline'
                    ? 'declined'
                    : $this->mockCardScenario(
                        $this->cardDigits((string) $request->input('card_number')),
                        (string) $request->input('secure_code')
                    );
                $payload = $this->cmi->certificationCallbackPayload($booking, $scenario, (float) $amount);
                $gatewayResponse = $this->processCallbackPayload($payload);
                $targetUrl = $scenario === 'approved' && $gatewayResponse->getStatusCode() === 200 ? $okUrl : $failUrl;

                return redirect()->to($this->appendReturnContext($targetUrl, [
                    'oid' => $oid,
                    'booking_id' => $booking->id,
                    'virtual_result' => $scenario,
                    'callback_status' => $gatewayResponse->getStatusCode(),
                ]));
            }
        }

        $nonce = bin2hex(random_bytes(16));
        $safeAmount = e((string) $amount);
        $safeDisplayAmount = e(number_format((float) $amount, 2));
        $safeOid = e((string) $oid);
        $safeCallbackUrl = e((string) $callbackUrl);
        $safeOkUrl = e((string) $okUrl);
        $safeFailUrl = e((string) $failUrl);
        $safeAction = e($request->url());
        $safeCardHolder = e((string) $request->input('card_holder', ''));
        $safeCardNumber = e((string) $request->input('card_number', ''));
        $safeExpiryMonth = e((string) $request->input('expiry_month', ''));
        $safeExpiryYear = e((string) $request->input('expiry_year', ''));
        $safeCvv = e((string) $request->input('cvv', ''));
        $safeSecureCode = e((string) $request->input('secure_code', ''));
        $errorSummary = $formErrors === []
            ? ''
            : '<div class="error-summary" role="alert"><strong>Payment could not be authorized.</strong><span>'.e(implode(' ', array_values($formErrors))).'</span></div>';
        $fieldError = fn (string $field): string => isset($formErrors[$field])
            ? '<p class="field-error">'.e($formErrors[$field]).'</p>'
            : '';
        $cardHolderError = $fieldError('card_holder');
        $cardNumberError = $fieldError('card_number');
        $expiryError = $fieldError('expiry');
        $cvvError = $fieldError('cvv');
        $secureCodeError = $fieldError('secure_code');

        $html = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>FreeWings Virtual CMI Checkout</title>
    <style nonce="{$nonce}">
        :root {
            color-scheme: light;
            --ink: #07111f;
            --muted: #667085;
            --paper: #fffdf8;
            --line: rgba(7, 17, 31, .1);
            --green: #0e8f76;
            --gold: #c8912e;
            --danger: #be123c;
        }

        * { box-sizing: border-box; }

        body {
            margin: 0;
            min-height: 100vh;
            background:
                radial-gradient(circle at 16% 12%, rgba(14, 143, 118, .28), transparent 28rem),
                radial-gradient(circle at 84% 0%, rgba(200, 145, 46, .22), transparent 24rem),
                linear-gradient(135deg, #06111f 0%, #102334 52%, #07111f 100%);
            color: var(--ink);
            font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            -webkit-font-smoothing: antialiased;
            text-rendering: geometricPrecision;
        }

        main {
            min-height: 100vh;
            display: grid;
            place-items: center;
            padding: clamp(18px, 4vw, 48px);
        }

        .checkout {
            width: min(1040px, 100%);
            display: grid;
            grid-template-columns: minmax(0, 1.02fr) minmax(360px, .98fr);
            overflow: hidden;
            border: 1px solid rgba(255, 255, 255, .2);
            border-radius: 34px;
            background: var(--paper);
            box-shadow: 0 34px 92px rgba(0, 0, 0, .42);
        }

        .summary {
            position: relative;
            padding: clamp(28px, 5vw, 52px);
            color: #fff;
            background:
                linear-gradient(135deg, rgba(255,255,255,.08) 0 1px, transparent 1px 34px),
                radial-gradient(circle at 82% 18%, rgba(14, 143, 118, .32), transparent 18rem),
                linear-gradient(145deg, #07111f 0%, #10283a 60%, #0b3a38 100%);
        }

        .summary::after {
            content: "";
            position: absolute;
            inset: auto 34px 34px auto;
            width: 9rem;
            height: 9rem;
            border: 1px solid rgba(255, 255, 255, .12);
            border-radius: 999px;
            opacity: .55;
        }

        .badge {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            border: 1px solid rgba(255, 255, 255, .16);
            border-radius: 999px;
            background: rgba(255, 255, 255, .08);
            padding: 10px 14px;
            color: rgba(255, 255, 255, .72);
            font-size: 10px;
            font-weight: 900;
            letter-spacing: .2em;
            text-transform: uppercase;
        }

        h1 {
            max-width: 10ch;
            margin: 30px 0 16px;
            color: #fff;
            font-size: clamp(36px, 6vw, 58px);
            line-height: .96;
            letter-spacing: -.055em;
        }

        .summary-copy {
            max-width: 34rem;
            margin: 0 0 34px;
            color: rgba(255, 255, 255, .72);
            font-size: 15px;
            font-weight: 720;
            line-height: 1.7;
        }

        .detail-grid {
            display: grid;
            gap: 14px;
        }

        .detail {
            border: 1px solid rgba(255, 255, 255, .12);
            border-radius: 24px;
            background: rgba(255, 255, 255, .075);
            padding: 18px;
            backdrop-filter: blur(18px);
        }

        .label {
            margin: 0 0 8px;
            color: rgba(255, 255, 255, .5);
            font-size: 10px;
            font-weight: 950;
            letter-spacing: .2em;
            text-transform: uppercase;
        }

        .order {
            margin: 0;
            overflow-wrap: anywhere;
            color: rgba(255, 255, 255, .92);
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 13px;
            font-weight: 850;
        }

        .amount {
            margin: 0;
            color: #fff;
            font-size: clamp(30px, 5vw, 44px);
            font-weight: 950;
            letter-spacing: -.04em;
        }

        .panel {
            padding: clamp(28px, 5vw, 52px);
            background:
                radial-gradient(circle at 100% 0%, rgba(14, 143, 118, .1), transparent 16rem),
                linear-gradient(180deg, rgba(255, 255, 255, .98), rgba(255, 250, 240, .96));
        }

        .eyebrow {
            margin: 0 0 10px;
            color: var(--green);
            font-size: 10px;
            font-weight: 950;
            letter-spacing: .22em;
            text-transform: uppercase;
        }

        h2 {
            margin: 0 0 14px;
            color: var(--ink);
            font-size: clamp(25px, 4vw, 34px);
            line-height: 1.05;
            letter-spacing: -.045em;
        }

        .panel-copy {
            margin: 0 0 28px;
            color: var(--muted);
            font-size: 13px;
            font-weight: 720;
            line-height: 1.7;
        }

        form {
            display: grid;
            gap: 12px;
        }

        .field-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
        }

        label {
            display: grid;
            gap: 7px;
            color: #344054;
            font-size: 10px;
            font-weight: 950;
            letter-spacing: .14em;
            text-transform: uppercase;
        }

        input {
            width: 100%;
            min-height: 54px;
            border: 1px solid rgba(7, 17, 31, .12);
            border-radius: 16px;
            background: rgba(255, 255, 255, .84);
            color: var(--ink);
            padding: 0 15px;
            font: inherit;
            font-size: 14px;
            font-weight: 760;
            letter-spacing: 0;
            outline: none;
            transition: border-color .18s ease, box-shadow .18s ease, background .18s ease;
        }

        input::placeholder { color: #98a2b3; }
        input:focus {
            border-color: rgba(14, 143, 118, .55);
            background: #fff;
            box-shadow: 0 0 0 4px rgba(14, 143, 118, .12);
        }

        .field-error {
            margin: 0;
            color: var(--danger);
            font-size: 11px;
            font-weight: 780;
            letter-spacing: 0;
            text-transform: none;
            line-height: 1.4;
        }

        .error-summary {
            display: grid;
            gap: 5px;
            border: 1px solid rgba(190, 18, 60, .18);
            border-radius: 18px;
            background: #fff1f3;
            padding: 14px;
            color: var(--danger);
            font-size: 12px;
            font-weight: 780;
            line-height: 1.5;
        }

        .error-summary strong {
            color: #9f1239;
            font-size: 13px;
        }

        button {
            min-height: 56px;
            border-radius: 18px;
            padding: 16px 18px;
            font: inherit;
            font-size: 12px;
            font-weight: 950;
            letter-spacing: .14em;
            text-transform: uppercase;
            cursor: pointer;
            transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
        }

        button:hover { transform: translateY(-1px); }
        button:focus-visible { outline: 4px solid rgba(14, 143, 118, .22); outline-offset: 3px; }

        .approve {
            border: 0;
            background: linear-gradient(135deg, #0e8f76, #126986);
            color: #fff;
            box-shadow: 0 18px 34px rgba(14, 143, 118, .24);
        }

        .decline {
            border: 1px solid rgba(190, 18, 60, .2);
            background: #fff1f3;
            color: var(--danger);
        }

        .cancel {
            border: 1px solid var(--line);
            background: rgba(255, 255, 255, .76);
            color: #475467;
        }

        .assurance {
            margin-top: 24px;
            border: 1px solid rgba(14, 143, 118, .14);
            border-radius: 22px;
            background: rgba(14, 143, 118, .075);
            padding: 18px;
            color: #42615b;
            font-size: 12px;
            font-weight: 760;
            line-height: 1.65;
        }

        .test-cards {
            display: grid;
            gap: 10px;
            margin: 18px 0 12px;
            border: 1px solid rgba(7, 17, 31, .08);
            border-radius: 22px;
            background: rgba(7, 17, 31, .035);
            padding: 16px;
        }

        .test-cards h3 {
            margin: 0;
            color: var(--ink);
            font-size: 12px;
            font-weight: 950;
            letter-spacing: .14em;
            text-transform: uppercase;
        }

        .test-card {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 8px;
            align-items: center;
            border-radius: 15px;
            background: rgba(255, 255, 255, .7);
            padding: 10px 12px;
            color: #475467;
            font-size: 12px;
            font-weight: 760;
        }

        .test-card code {
            color: var(--ink);
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 12px;
            font-weight: 850;
        }

        .test-card span:last-child {
            color: #667085;
            font-size: 10px;
            font-weight: 950;
            letter-spacing: .12em;
            text-transform: uppercase;
        }

        @media (max-width: 760px) {
            main { padding: 12px; align-items: start; }
            .checkout { grid-template-columns: 1fr; border-radius: 28px; }
            .summary, .panel { padding: 26px; }
            h1 { max-width: 11ch; margin-top: 24px; }
            .summary-copy { margin-bottom: 24px; }
            .field-grid { grid-template-columns: 1fr; }
        }
    </style>
</head>
<body>
    <main>
    <div class="checkout">
        <section class="summary">
            <div class="badge">Virtual CMI - Morocco Sandbox</div>
            <h1>Complete a safe test payment.</h1>
            <p class="summary-copy">This hosted simulator behaves like CMI during local and staging certification, but never asks for real card data and never charges a real account.</p>
            <div class="detail-grid">
                <div class="detail">
                    <p class="label">Order</p>
                    <p class="order">{$safeOid}</p>
                </div>
                <div class="detail">
                    <p class="label">Settlement</p>
                    <p class="amount">{$safeDisplayAmount} MAD</p>
                </div>
            </div>
        </section>
        <section class="panel">
            <p class="eyebrow">Virtual account</p>
            <h2>Card authorization</h2>
            <p class="panel-copy">Enter the virtual card details exactly like a hosted CMI payment. Test credentials decide whether the gateway approves, declines, or fails 3D Secure.</p>
            {$errorSummary}
            <div class="test-cards" aria-label="CMI virtual test cards">
                <h3>Virtual CMI test cards</h3>
                <div class="test-card"><span><code>4111 1111 1111 1111</code></span><span>Approved</span></div>
                <div class="test-card"><span><code>5555 5555 5555 4444</code></span><span>Approved</span></div>
                <div class="test-card"><span><code>4000 0000 0000 0002</code></span><span>Declined</span></div>
                <div class="test-card"><span><code>4000 0000 0000 9995</code></span><span>3DS failed</span></div>
                <p class="panel-copy">Use any future expiry, any 3 or 4 digit CVV, and OTP <strong>123456</strong> for successful 3D Secure.</p>
            </div>
            <form method="POST" action="{$safeAction}">
                <input type="hidden" name="amount" value="{$safeAmount}">
                <input type="hidden" name="oid" value="{$safeOid}">
                <input type="hidden" name="callbackUrl" value="{$safeCallbackUrl}">
                <input type="hidden" name="okUrl" value="{$safeOkUrl}">
                <input type="hidden" name="failUrl" value="{$safeFailUrl}">
                <label>
                    Cardholder name
                    <input name="card_holder" autocomplete="cc-name" value="{$safeCardHolder}" placeholder="ANASS FREEWINGS">
                    {$cardHolderError}
                </label>
                <label>
                    Card number
                    <input name="card_number" autocomplete="cc-number" inputmode="numeric" value="{$safeCardNumber}" placeholder="4111 1111 1111 1111">
                    {$cardNumberError}
                </label>
                <div class="field-grid">
                    <label>
                        Expiry month
                        <input name="expiry_month" autocomplete="cc-exp-month" inputmode="numeric" maxlength="2" value="{$safeExpiryMonth}" placeholder="12">
                    </label>
                    <label>
                        Expiry year
                        <input name="expiry_year" autocomplete="cc-exp-year" inputmode="numeric" maxlength="4" value="{$safeExpiryYear}" placeholder="28">
                    </label>
                </div>
                {$expiryError}
                <div class="field-grid">
                    <label>
                        CVV
                        <input name="cvv" autocomplete="cc-csc" inputmode="numeric" maxlength="4" value="{$safeCvv}" placeholder="123">
                        {$cvvError}
                    </label>
                    <label>
                        3D Secure OTP
                        <input name="secure_code" inputmode="numeric" maxlength="6" value="{$safeSecureCode}" placeholder="123456">
                        {$secureCodeError}
                    </label>
                </div>
                <button class="approve" type="submit" name="mock_action" value="pay">Pay securely</button>
                <button class="cancel" type="submit" name="mock_action" value="cancel">Cancel checkout</button>
            </form>
            <div class="assurance">
                No PAN, CVV, or real card data is requested or stored. This virtual page is for local and staging workflow certification only.
            </div>
        </section>
    </div>
    </main>
</body>
</html>
HTML;

        return response($html, $formErrors === [] ? 200 : 422)
            ->header('Content-Type', 'text/html; charset=UTF-8')
            ->header('Content-Security-Policy', "default-src 'none'; style-src 'nonce-{$nonce}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    }

    private function mockCardCredentialErrors(Request $request): array
    {
        $errors = [];
        $cardHolder = trim((string) $request->input('card_holder'));
        $cardNumber = $this->cardDigits((string) $request->input('card_number'));
        $expiryMonth = preg_replace('/\D+/', '', (string) $request->input('expiry_month'));
        $expiryYear = preg_replace('/\D+/', '', (string) $request->input('expiry_year'));
        $cvv = preg_replace('/\D+/', '', (string) $request->input('cvv'));
        $secureCode = preg_replace('/\D+/', '', (string) $request->input('secure_code'));

        if (mb_strlen($cardHolder) < 2 || mb_strlen($cardHolder) > 80) {
            $errors['card_holder'] = 'Enter the name printed on the virtual card.';
        }

        if (! ctype_digit($cardNumber) || strlen($cardNumber) < 13 || strlen($cardNumber) > 19 || ! $this->passesLuhn($cardNumber)) {
            $errors['card_number'] = 'Enter a valid virtual card number.';
        } elseif (! array_key_exists($cardNumber, $this->mockCardScenarios())) {
            $errors['card_number'] = 'Use one of the listed FreeWings CMI test cards.';
        }

        $month = ctype_digit($expiryMonth) ? (int) $expiryMonth : 0;
        $year = ctype_digit($expiryYear) ? (int) $expiryYear : 0;
        $fullYear = $year < 100 ? 2000 + $year : $year;
        $expiresAtEndOfMonth = $month >= 1 && $month <= 12 && $fullYear >= 2000
            ? now()->setDate($fullYear, $month, 1)->endOfMonth()
            : null;

        if (! $expiresAtEndOfMonth || $expiresAtEndOfMonth->isPast()) {
            $errors['expiry'] = 'Use a future expiry month and year.';
        }

        if (! ctype_digit($cvv) || ! in_array(strlen($cvv), [3, 4], true)) {
            $errors['cvv'] = 'Enter a 3 or 4 digit CVV.';
        }

        if (! ctype_digit($secureCode) || strlen($secureCode) !== 6) {
            $errors['secure_code'] = 'Enter the 6 digit 3D Secure OTP.';
        }

        return $errors;
    }

    private function cardDigits(string $value): string
    {
        return preg_replace('/\D+/', '', $value) ?? '';
    }

    private function mockCardScenario(string $cardNumber, string $secureCode): string
    {
        if ($this->cardDigits($secureCode) !== '123456') {
            return 'authentication_failed';
        }

        return $this->mockCardScenarios()[$cardNumber] ?? 'declined';
    }

    private function mockCardScenarios(): array
    {
        return [
            '4111111111111111' => 'approved',
            '5555555555554444' => 'approved',
            '4000000000000002' => 'declined',
            '4000000000009995' => 'authentication_failed',
        ];
    }

    private function passesLuhn(string $digits): bool
    {
        $sum = 0;
        $alternate = false;

        for ($i = strlen($digits) - 1; $i >= 0; $i--) {
            $number = (int) $digits[$i];

            if ($alternate) {
                $number *= 2;
                if ($number > 9) {
                    $number -= 9;
                }
            }

            $sum += $number;
            $alternate = ! $alternate;
        }

        return $sum > 0 && $sum % 10 === 0;
    }

    private function appendReturnContext(string $url, array $context): string
    {
        $separator = str_contains($url, '?') ? '&' : '?';

        return $url.$separator.http_build_query($context);
    }

    private function queuePaymentStatusNotification(Booking $booking): void
    {
        $booking->loadMissing('user');

        if ($booking->user?->email) {
            Mail::to($booking->user->email)->queue(new BookingPaymentStatusUpdated($booking->fresh(['bookable', 'user'])));
        }
    }
}
