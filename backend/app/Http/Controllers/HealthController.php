<?php

namespace App\Http\Controllers;

use App\Http\Resources\PlatformHealthResource;
use App\Models\Booking;
use App\Models\ContactMessage;
use App\Models\ModerationLog;
use App\Models\PaymentEvent;
use App\Models\Professional;
use App\Services\CmiPaymentService;
use App\Services\SentryReporter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    public function __construct(
        private readonly CmiPaymentService $cmi,
        private readonly SentryReporter $sentry
    ) {}

    public function publicStatus(Request $request): JsonResponse
    {
        $checks = [
            'database' => $this->databaseCheck(),
            'storage' => $this->storageCheck(),
        ];

        $status = $this->statusFromChecks($checks);

        return response()->json([
            'status' => $status,
            'service' => config('app.name', 'FreeWings'),
            'checked_at' => now()->toISOString(),
            'request_id' => $request->attributes->get('request_id'),
            'checks' => collect($checks)
                ->map(fn (array $check) => ['status' => $check['status']])
                ->all(),
        ], $status === 'ok' ? 200 : 503);
    }

    public function admin(Request $request): JsonResponse
    {
        $checks = [
            'database' => $this->databaseCheck(),
            'cache' => $this->cacheCheck(),
            'storage' => $this->storageCheck(),
            'queue' => $this->queueCheck(),
        ];
        $status = $this->statusFromChecks($checks);
        $cmiReport = $this->cmi->configurationReport();

        return response()->json([
            'status' => $status,
            'service' => config('app.name', 'FreeWings'),
            'environment' => app()->environment(),
            'checked_at' => now()->toISOString(),
            'request_id' => $request->attributes->get('request_id'),
            'checks' => $checks,
            'platform' => new PlatformHealthResource([
                'load' => function_exists('sys_getloadavg') ? (float) (sys_getloadavg()[0] ?? 0) : 0,
                'memory' => memory_get_usage(true),
                'storage' => @disk_free_space(storage_path()) ?: 0,
            ]),
            'observability' => [
                'http_telemetry_enabled' => (bool) config('observability.http.enabled'),
                'http_sample_rate' => (float) config('observability.http.sample_rate'),
                'slow_request_ms' => (int) config('observability.http.slow_request_ms'),
                'log_channel' => config('logging.default'),
                'sentry' => $this->sentry->status(),
            ],
            'payments' => [
                'cmi' => [
                    'environment' => $this->cmi->environment(),
                    'ready_for_checkout' => $cmiReport['ready_for_checkout'],
                    'ready_for_production' => $cmiReport['ready_for_production'],
                    'blocking_count' => $cmiReport['blocking_count'],
                ],
            ],
            'operations' => $this->operationsSnapshot(),
        ], $status === 'ok' ? 200 : 503);
    }

    private function databaseCheck(): array
    {
        $started = microtime(true);

        try {
            DB::select('select 1');

            return $this->check('ok', $started, [
                'connection' => config('database.default'),
            ]);
        } catch (Throwable $exception) {
            return $this->check('down', $started, [
                'message' => $exception->getMessage(),
            ]);
        }
    }

    private function cacheCheck(): array
    {
        $started = microtime(true);
        $key = 'health:'.str_replace('.', ':', (string) microtime(true));

        try {
            Cache::put($key, 'ok', now()->addMinute());
            $healthy = Cache::get($key) === 'ok';
            Cache::forget($key);

            return $this->check($healthy ? 'ok' : 'degraded', $started, [
                'store' => config('cache.default'),
            ]);
        } catch (Throwable $exception) {
            return $this->check('down', $started, [
                'store' => config('cache.default'),
                'message' => $exception->getMessage(),
            ]);
        }
    }

    private function storageCheck(): array
    {
        $started = microtime(true);
        $path = storage_path('framework');

        return $this->check(is_writable($path) ? 'ok' : 'down', $started, [
            'path' => 'storage/framework',
            'free_bytes' => @disk_free_space(storage_path()) ?: 0,
        ]);
    }

    private function queueCheck(): array
    {
        return [
            'status' => 'ok',
            'driver' => config('queue.default'),
            'observed_at' => now()->toISOString(),
        ];
    }

    private function operationsSnapshot(): array
    {
        return [
            'pending_bookings' => Booking::where('status', Booking::STATUS_PENDING)->count(),
            'confirmed_unpaid_bookings' => Booking::where('status', Booking::STATUS_CONFIRMED)
                ->where('payment_status', Booking::PAYMENT_UNPAID)
                ->count(),
            'confirmed_unpaid_total_mad' => (float) Booking::where('status', Booking::STATUS_CONFIRMED)
                ->where('payment_status', Booking::PAYMENT_UNPAID)
                ->sum('total_price'),
            'paid_bookings' => Booking::where('payment_status', Booking::PAYMENT_PAID)->count(),
            'refunded_bookings' => Booking::where('payment_status', Booking::PAYMENT_REFUNDED)->count(),
            'cmi_events_need_review' => $this->paymentExceptionQuery()->count(),
            'cmi_stale_received_events' => PaymentEvent::where('provider', PaymentEvent::PROVIDER_CMI)
                ->where('status', PaymentEvent::STATUS_RECEIVED)
                ->where('received_at', '<=', now()->subMinutes(15))
                ->count(),
            'cmi_failed_events' => PaymentEvent::where('provider', PaymentEvent::PROVIDER_CMI)
                ->where('status', PaymentEvent::STATUS_FAILED)
                ->count(),
            'cmi_unmatched_events' => PaymentEvent::where('provider', PaymentEvent::PROVIDER_CMI)
                ->whereNull('booking_id')
                ->whereIn('status', [PaymentEvent::STATUS_FAILED, PaymentEvent::STATUS_IGNORED])
                ->count(),
            'pending_partner_verifications' => Professional::where('verification_status', 'pending')->count(),
            'open_support_messages' => ContactMessage::where('status', ContactMessage::STATUS_NEW)->count(),
            'audit_events_24h' => ModerationLog::where('created_at', '>=', now()->subDay())->count(),
        ];
    }

    private function paymentExceptionQuery()
    {
        return PaymentEvent::where('provider', PaymentEvent::PROVIDER_CMI)
            ->where(function ($query) {
                $query
                    ->whereIn('status', [PaymentEvent::STATUS_FAILED, PaymentEvent::STATUS_IGNORED])
                    ->orWhere(function ($staleQuery) {
                        $staleQuery
                            ->where('status', PaymentEvent::STATUS_RECEIVED)
                            ->where('received_at', '<=', now()->subMinutes(15));
                    });
            });
    }

    private function check(string $status, float $started, array $extra = []): array
    {
        return [
            'status' => $status,
            'latency_ms' => round((microtime(true) - $started) * 1000, 2),
            ...$extra,
        ];
    }

    private function statusFromChecks(array $checks): string
    {
        return collect($checks)->contains(fn (array $check) => $check['status'] === 'down')
            ? 'degraded'
            : 'ok';
    }
}
