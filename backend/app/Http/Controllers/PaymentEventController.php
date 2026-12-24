<?php

namespace App\Http\Controllers;

use App\Http\Resources\PaymentEventResource;
use App\Models\Booking;
use App\Models\PaymentEvent;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentEventController extends Controller
{
    private const STALE_RECEIVED_MINUTES = 15;

    public function index(Request $request)
    {
        $validated = $this->validatedFilters($request);

        $events = $this->filteredQuery($validated)
            ->latest('received_at')
            ->paginate($validated['per_page'] ?? 20)
            ->withQueryString();

        return PaymentEventResource::collection($events)
            ->additional(['summary' => $this->summary()]);
    }

    public function export(Request $request): StreamedResponse
    {
        $validated = $this->validatedFilters($request);
        $filename = 'freewings-cmi-reconciliation-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($validated) {
            $handle = fopen('php://output', 'w');

            fputcsv($handle, [
                'received_at',
                'processed_at',
                'provider',
                'status',
                'event_type',
                'event_id',
                'booking_id',
                'order_id',
                'payment_reference',
                'payment_status',
                'gateway_status',
                'authorization_code',
                'needs_review',
                'review_reason',
                'total_price_mad',
                'traveler_name',
                'traveler_email',
                'listing',
            ], ',', '"', '');

            $this->filteredQuery($validated)
                ->latest('received_at')
                ->chunk(200, function ($events) use ($handle) {
                    foreach ($events as $event) {
                        $booking = $event->booking;

                        fputcsv($handle, array_map([$this, 'safeCsvCell'], [
                            $event->received_at?->toISOString(),
                            $event->processed_at?->toISOString(),
                            $event->provider,
                            $event->status,
                            $event->event_type,
                            $event->event_id,
                            $event->booking_id,
                            $booking?->payment_order_id,
                            $booking?->payment_reference,
                            $booking?->payment_status,
                            $booking?->payment_gateway_status,
                            $booking?->payment_authorization_code,
                            $this->needsReview($event) ? 'yes' : 'no',
                            $this->reviewReason($event),
                            $booking === null ? null : number_format((float) $booking->total_price, 2, '.', ''),
                            $booking?->user?->name,
                            $booking?->user?->email,
                            $this->bookableLabel($booking?->bookable),
                        ]), ',', '"', '');
                    }
                });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }

    private function safeCsvCell(mixed $value): mixed
    {
        // User/provider-originated strings must not be interpreted as spreadsheet formulas.
        if (is_string($value) && preg_match('/^(?:[\t\r\n]|[\x00-\x20]*[=+@-])/', $value)) {
            return "'".$value;
        }

        return $value;
    }

    private function validatedFilters(Request $request): array
    {
        return $request->validate([
            'provider' => ['sometimes', 'string', 'max:50'],
            'status' => ['sometimes', Rule::in([
                PaymentEvent::STATUS_RECEIVED,
                PaymentEvent::STATUS_PROCESSED,
                PaymentEvent::STATUS_IGNORED,
                PaymentEvent::STATUS_FAILED,
            ])],
            'booking_id' => ['sometimes', 'uuid'],
            'search' => ['sometimes', 'string', 'max:255'],
            'received_from' => ['sometimes', 'date'],
            'received_to' => ['sometimes', 'date', 'after_or_equal:received_from'],
            'exception' => ['sometimes', 'boolean'],
            'per_page' => ['sometimes', 'integer', 'between:1,50'],
        ]);
    }

    private function filteredQuery(array $validated): Builder
    {
        return PaymentEvent::query()
            ->with(['booking.bookable', 'booking.user'])
            ->when($validated['provider'] ?? null, fn ($query, $provider) => $query->where('provider', $provider))
            ->when($validated['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($validated['booking_id'] ?? null, fn ($query, $bookingId) => $query->where('booking_id', $bookingId))
            ->when($validated['received_from'] ?? null, fn ($query, $date) => $query->where('received_at', '>=', $date))
            ->when($validated['received_to'] ?? null, fn ($query, $date) => $query->where('received_at', '<=', Carbon::parse($date)->endOfDay()))
            ->when($this->filterEnabled($validated['exception'] ?? false), function ($query) {
                $this->exceptionScope($query);
            })
            ->when($validated['search'] ?? null, function ($query, $search) {
                $needle = trim($search);

                $query->where(function ($searchQuery) use ($needle) {
                    $searchQuery
                        ->where('event_id', 'like', "%{$needle}%")
                        ->orWhere('event_type', 'like', "%{$needle}%")
                        ->orWhereHas('booking', function ($bookingQuery) use ($needle) {
                            $bookingQuery
                                ->where('id', 'like', "%{$needle}%")
                                ->orWhere('payment_reference', 'like', "%{$needle}%")
                                ->orWhere('payment_order_id', 'like', "%{$needle}%");
                        });
                });
            });
    }

    private function summary(): array
    {
        $staleCutoff = now()->subMinutes(self::STALE_RECEIVED_MINUTES);
        $confirmedUnpaid = Booking::where('status', Booking::STATUS_CONFIRMED)
            ->where('payment_status', Booking::PAYMENT_UNPAID);

        return [
            'total' => PaymentEvent::count(),
            'received' => PaymentEvent::where('status', PaymentEvent::STATUS_RECEIVED)->count(),
            'processed' => PaymentEvent::where('status', PaymentEvent::STATUS_PROCESSED)->count(),
            'ignored' => PaymentEvent::where('status', PaymentEvent::STATUS_IGNORED)->count(),
            'failed' => PaymentEvent::where('status', PaymentEvent::STATUS_FAILED)->count(),
            'stale_received' => PaymentEvent::where('status', PaymentEvent::STATUS_RECEIVED)
                ->where('received_at', '<=', $staleCutoff)
                ->count(),
            'needs_review' => $this->exceptionScope(PaymentEvent::query())->count(),
            'unmatched' => PaymentEvent::whereNull('booking_id')
                ->whereIn('status', [PaymentEvent::STATUS_IGNORED, PaymentEvent::STATUS_FAILED])
                ->count(),
            'confirmed_unpaid_bookings' => (clone $confirmedUnpaid)->count(),
            'confirmed_unpaid_total_mad' => (float) (clone $confirmedUnpaid)->sum('total_price'),
        ];
    }

    private function exceptionScope(Builder $query): Builder
    {
        $staleCutoff = now()->subMinutes(self::STALE_RECEIVED_MINUTES);

        return $query->where(function ($exceptionQuery) use ($staleCutoff) {
            $exceptionQuery
                ->whereIn('status', [PaymentEvent::STATUS_FAILED, PaymentEvent::STATUS_IGNORED])
                ->orWhere(function ($staleQuery) use ($staleCutoff) {
                    $staleQuery
                        ->where('status', PaymentEvent::STATUS_RECEIVED)
                        ->where('received_at', '<=', $staleCutoff);
                });
        });
    }

    private function filterEnabled(mixed $value): bool
    {
        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }

    private function needsReview(PaymentEvent $event): bool
    {
        return $this->reviewReason($event) !== '';
    }

    private function reviewReason(PaymentEvent $event): string
    {
        if ($event->status === PaymentEvent::STATUS_FAILED) {
            return 'Payment event failed processing';
        }

        if ($event->status === PaymentEvent::STATUS_IGNORED) {
            return $event->booking_id
                ? 'Payment event was ignored after booking reconciliation'
                : 'Payment event could not be matched to a booking';
        }

        if (
            $event->status === PaymentEvent::STATUS_RECEIVED
            && $event->received_at
            && $event->received_at->lessThanOrEqualTo(now()->subMinutes(self::STALE_RECEIVED_MINUTES))
        ) {
            return 'Payment event has not been processed within 15 minutes';
        }

        return '';
    }

    private function bookableLabel(mixed $bookable): string
    {
        if (! $bookable) {
            return '';
        }

        return $bookable->title ?? $bookable->name ?? class_basename($bookable);
    }
}
