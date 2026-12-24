<?php

namespace App\Http\Controllers;

use App\Http\Resources\BookingResource;
use App\Mail\BookingConfirmation;
use App\Mail\BookingPaymentStatusUpdated;
use App\Mail\BookingStatusUpdated;
use App\Models\Activity;
use App\Models\Booking;
use App\Models\Hotel;
use App\Models\PaymentEvent;
use App\Models\Restaurant;
use App\Models\Room;
use App\Models\Tour;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class BookingController extends Controller
{
    public function userBookings()
    {
        $bookings = Auth::user()->bookings()
            ->with('bookable')
            ->latest()
            ->get();

        return BookingResource::collection($bookings);
    }

    public function professionalBookings()
    {
        $user = Auth::user();
        if ($user->role !== 'professional') {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $professional = $user->professional;
        if (! $professional) {
            return response()->json(['message' => 'Professional profile not found'], 404);
        }

        // Get bookings for tours owned by this professional
        $tourIds = $professional->tours()->pluck('id');
        $bookings = Booking::whereIn('bookable_id', $tourIds)
            ->where('bookable_type', 'App\Models\Tour')
            ->with(['bookable', 'user'])
            ->latest()
            ->get();

        return BookingResource::collection($bookings);
    }

    public function adminBookings(Request $request)
    {
        $validated = $request->validate([
            'status' => ['sometimes', Rule::in([
                Booking::STATUS_PENDING,
                Booking::STATUS_CONFIRMED,
                Booking::STATUS_CANCELLED,
                Booking::STATUS_COMPLETED,
                Booking::STATUS_REJECTED,
            ])],
            'payment_status' => ['sometimes', Rule::in([
                Booking::PAYMENT_UNPAID,
                Booking::PAYMENT_PAID,
                Booking::PAYMENT_REFUNDED,
            ])],
            'search' => ['sometimes', 'string', 'max:255'],
            'start_from' => ['sometimes', 'date'],
            'start_to' => ['sometimes', 'date', 'after_or_equal:start_from'],
            'min_total' => ['sometimes', 'numeric', 'min:0'],
            'max_total' => ['sometimes', 'numeric', 'gte:min_total'],
            'payment_provider' => ['sometimes', 'string', 'max:50'],
            'payment_review' => ['sometimes', 'boolean'],
            'per_page' => ['sometimes', 'integer', 'between:1,50'],
        ]);

        $bookingsQuery = Booking::query()
            ->with(['bookable', 'user'])
            ->when($validated['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($validated['payment_status'] ?? null, fn ($query, $status) => $query->where('payment_status', $status))
            ->when($validated['search'] ?? null, fn ($query, $search) => $this->applyAdminBookingSearch($query, $search))
            ->when($validated['start_from'] ?? null, fn ($query, $date) => $query->whereDate('start_date', '>=', $date))
            ->when($validated['start_to'] ?? null, fn ($query, $date) => $query->whereDate('start_date', '<=', $date))
            ->when($validated['min_total'] ?? null, fn ($query, $total) => $query->where('total_price', '>=', $total))
            ->when($validated['max_total'] ?? null, fn ($query, $total) => $query->where('total_price', '<=', $total))
            ->when($validated['payment_provider'] ?? null, fn ($query, $provider) => $query->where('payment_provider', $provider))
            ->when($this->filterEnabled($validated['payment_review'] ?? false), function ($query) {
                $this->applyPaymentReviewScope($query);
            });

        $summary = $this->adminBookingSummary(clone $bookingsQuery);
        $bookings = $bookingsQuery
            ->latest()
            ->paginate($validated['per_page'] ?? 20)
            ->withQueryString();

        return BookingResource::collection($bookings)
            ->additional(['summary' => $summary]);
    }

    public function availability(Request $request)
    {
        $validated = $request->validate($this->bookingValidationRules());
        $bookable = $this->findBookableForBooking($validated['bookable_type'], $validated['bookable_id']);

        if (! $bookable) {
            return response()->json(['message' => 'Bookable resource not found.'], 404);
        }

        $available = $this->hasCapacity($validated);

        return response()->json([
            'available' => $available,
            'reason' => $available ? null : 'Not enough availability for the requested guest count.',
            'bookable_id' => $validated['bookable_id'],
            'bookable_type' => $validated['bookable_type'],
            'start_date' => Carbon::parse($validated['start_date'])->toDateString(),
            'end_date' => empty($validated['end_date']) ? null : Carbon::parse($validated['end_date'])->toDateString(),
            'guests_count' => (int) $validated['guests_count'],
            'total_price' => $this->calculateTotalPrice($bookable, $validated),
            'pricing' => $this->pricingSnapshot($bookable, $validated),
            'capacity' => $this->capacitySnapshot($bookable, $validated),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->bookingValidationRules());

        $bookable = $this->findBookableForBooking($validated['bookable_type'], $validated['bookable_id']);

        if (! $bookable) {
            return response()->json(['message' => 'Bookable resource not found.'], 404);
        }

        $idempotencyKey = $request->header('Idempotency-Key') ?: md5(json_encode($validated));
        $lockKey = "booking_creation_" . \Illuminate\Support\Facades\Auth::id() . "_" . $idempotencyKey;

        $lock = \Illuminate\Support\Facades\Cache::lock($lockKey, 10);

        if (! $lock->get()) {
            return response()->json(['message' => 'A booking request is already being processed.'], 429);
        }

        try {
            return DB::transaction(function () use ($validated) {
                // Serialize reservations of the same listing across all travelers, including when no booking exists yet.
                $validated['bookable_type']::query()->lockForUpdate()->find($validated['bookable_id']);
                $bookable = $this->findBookableForBooking($validated['bookable_type'], $validated['bookable_id']);
                if (! $bookable) {
                    return response()->json(['message' => 'Bookable resource not found.'], 404);
                }

                if ($this->hasDuplicateActiveBooking($validated)) {
                    return response()->json(['message' => 'You already have an active booking for this item on this date.'], 409);
                }

                if (! $this->hasCapacity($validated)) {
                    return response()->json(['message' => 'Not enough availability for the requested guest count.'], 409);
                }

                $booking = Auth::user()->bookings()->create([
                    ...$validated,
                    'total_price' => $this->calculateTotalPrice($bookable, $validated),
                    'status' => Booking::STATUS_CONFIRMED,
                    'payment_status' => Booking::PAYMENT_UNPAID,
                    'confirmed_at' => now(),
                    'meta' => [
                        'pricing' => $this->pricingSnapshot($bookable, $validated),
                        'capacity' => $this->capacitySnapshot($bookable, $validated),
                        'lifecycle_events' => [[
                            'event' => 'auto_confirmed',
                            'at' => now()->toISOString(),
                            'actor_type' => 'system',
                            'reason' => 'Available inventory is reserved immediately for direct checkout.',
                        ]],
                    ],
                ])->load('bookable');

                Mail::to(Auth::user()->email)->queue(new BookingConfirmation($booking));

                return (new BookingResource($booking))
                    ->response()
                    ->setStatusCode(201);
            });
        } finally {
            $lock->release();
        }
    }

    public function show($id)
    {
        $booking = Booking::with('bookable')->findOrFail($id);

        if ($booking->user_id !== Auth::id() && Auth::user()->role !== 'admin') {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return new BookingResource($booking);
    }

    public function cancel(Request $request, $id)
    {
        $validated = $request->validate([
            'reason' => 'nullable|string|max:500',
            'refund_reference' => 'nullable|string|max:100',
            'refund_method' => ['nullable', Rule::in(['manual', 'cmi_backoffice', 'bank_transfer', 'cash', 'other'])],
            'notes' => 'nullable|string|max:500',
        ]);

        $booking = Auth::user()->bookings()->findOrFail($id);

        if (! $booking->canBeCancelled()) {
            return response()->json(['message' => 'This booking can no longer be cancelled.'], 409);
        }

        $needsRefund = $booking->requiresRefundOnCancel();

        $booking->update([
            'status' => Booking::STATUS_CANCELLED,
            'cancelled_at' => now(),
            'payment_gateway_status' => $needsRefund ? 'refund_pending' : $booking->payment_gateway_status,
            'meta' => $booking->appendLifecycleEvent(
                $needsRefund ? 'cancelled_refund_pending' : 'cancelled',
                [
                    'actor_type' => 'traveler',
                    'actor_id' => Auth::id(),
                    'reason' => $validated['reason'] ?? null,
                    'needs_refund' => $needsRefund,
                ]
            ),
        ]);
        $this->queueStatusNotification($booking);

        $response = new BookingResource($booking->load('bookable'));

        if ($needsRefund) {
            return $response->additional([
                'notice' => 'Your cancellation has been registered. A refund will be processed by the FreeWings team.',
            ]);
        }

        return $response;
    }

    public function confirm(Request $request, $id)
    {
        return DB::transaction(function () use ($request, $id) {
            $booking = Booking::findOrFail($id);
            // Use the same lock order as booking creation before changing availability.
            $booking->bookable()->lockForUpdate()->first();
            $booking = Booking::lockForUpdate()->findOrFail($id);

            // Verify the authenticated user owns the bookable resource or is admin
            if (Auth::user()->role === 'admin') {
                if (! $booking->isPending()) {
                    return response()->json(['message' => 'Only pending bookings can be confirmed.'], 409);
                }

                $availabilityError = $this->confirmationAvailabilityError($booking);
                if ($availabilityError) {
                    return $availabilityError;
                }

                $booking->update([
                    'status' => Booking::STATUS_CONFIRMED,
                    'confirmed_at' => now(),
                    'meta' => $booking->appendLifecycleEvent('confirmed', [
                        'actor_type' => 'admin',
                        'actor_id' => Auth::id(),
                    ]),
                ]);
                $this->auditAdminAction(
                    $request,
                    'booking_confirmation',
                    $booking,
                    'approved',
                    'Confirmed booking'
                );
                $this->queueStatusNotification($booking);

                return new BookingResource($booking->load(['bookable', 'user']));
            }

            $professional = Auth::user()->professional;
            if (
                $booking->bookable_type !== Tour::class ||
                ! $professional ||
                ! $professional->tours()->whereKey($booking->bookable_id)->exists()
            ) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }

            if (! $booking->isPending()) {
                return response()->json(['message' => 'Only pending bookings can be confirmed.'], 409);
            }

            $availabilityError = $this->confirmationAvailabilityError($booking);
            if ($availabilityError) {
                return $availabilityError;
            }

            $booking->update([
                'status' => Booking::STATUS_CONFIRMED,
                'confirmed_at' => now(),
                'meta' => $booking->appendLifecycleEvent('confirmed', [
                    'actor_type' => 'professional',
                    'actor_id' => Auth::id(),
                ]),
            ]);
            $this->queueStatusNotification($booking);

            return new BookingResource($booking->load(['bookable', 'user']));
        });
    }

    public function reject(Request $request, $id)
    {
        $booking = Booking::findOrFail($id);

        if (Auth::user()->role === 'admin') {
            if (! $booking->isPending()) {
                return response()->json(['message' => 'Only pending bookings can be rejected.'], 409);
            }

            $booking->update([
                'status' => Booking::STATUS_REJECTED,
                'rejected_at' => now(),
                'meta' => $booking->appendLifecycleEvent('rejected', [
                    'actor_type' => 'admin',
                    'actor_id' => Auth::id(),
                ]),
            ]);
            $this->auditAdminAction(
                $request,
                'booking_rejection',
                $booking,
                'rejected',
                'Rejected booking'
            );
            $this->queueStatusNotification($booking);

            return new BookingResource($booking->load(['bookable', 'user']));
        }

        $professional = Auth::user()->professional;
        if (
            $booking->bookable_type !== Tour::class ||
            ! $professional ||
            ! $professional->tours()->whereKey($booking->bookable_id)->exists()
        ) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (! $booking->isPending()) {
            return response()->json(['message' => 'Only pending bookings can be rejected.'], 409);
        }

        $booking->update([
            'status' => Booking::STATUS_REJECTED,
            'rejected_at' => now(),
            'meta' => $booking->appendLifecycleEvent('rejected', [
                'actor_type' => 'professional',
                'actor_id' => Auth::id(),
            ]),
        ]);
        $this->queueStatusNotification($booking);

        return new BookingResource($booking->load(['bookable', 'user']));
    }

    public function markPaid(Request $request, $id)
    {
        $validated = $request->validate([
            'payment_reference' => 'nullable|string|max:100',
            'payment_method' => 'nullable|string|max:50',
            'notes' => 'nullable|string|max:500',
        ]);

        return DB::transaction(function () use ($id, $request, $validated) {
            $booking = Booking::with(['bookable', 'user'])->lockForUpdate()->findOrFail($id);

            if ($booking->status !== Booking::STATUS_CONFIRMED) {
                return response()->json(['message' => 'Only confirmed bookings can be marked as paid.'], 409);
            }

            if ($booking->payment_status !== Booking::PAYMENT_UNPAID) {
                return response()->json(['message' => 'Only unpaid bookings can be marked as paid.'], 409);
            }

            $reference = $validated['payment_reference'] ?? $this->manualPaymentReference($booking);
            $booking->update([
                'payment_status' => Booking::PAYMENT_PAID,
                'payment_reference' => $reference,
                'paid_at' => now(),
                'meta' => $booking->appendLifecycleEvent('payment_paid', [
                    'actor_type' => 'admin',
                    'actor_id' => Auth::id(),
                    'payment_reference' => $reference,
                    'payment_method' => $validated['payment_method'] ?? 'manual',
                    'notes' => $validated['notes'] ?? null,
                ]),
            ]);
            $this->auditAdminAction(
                $request,
                'booking_payment_mark_paid',
                $booking,
                'approved',
                'Marked booking payment as paid'
            );
            $this->queuePaymentStatusNotification($booking);

            return new BookingResource($booking->fresh()->load(['bookable', 'user']));
        });
    }

    public function refund(Request $request, $id)
    {
        $validated = $request->validate([
            'reason' => 'nullable|string|max:500',
            'refund_reference' => 'nullable|string|max:100',
            'refund_method' => ['nullable', Rule::in(['manual', 'cmi_backoffice', 'bank_transfer', 'cash', 'other'])],
            'notes' => 'nullable|string|max:500',
        ]);

        return DB::transaction(function () use ($id, $request, $validated) {
            $booking = Booking::with(['bookable', 'user'])->lockForUpdate()->findOrFail($id);

            if ($booking->payment_status !== Booking::PAYMENT_PAID) {
                return response()->json(['message' => 'Only paid bookings can be refunded.'], 409);
            }

            if (
                $booking->payment_provider === PaymentEvent::PROVIDER_CMI
                && app(\App\Services\CmiPaymentService::class)->environment() !== 'mock'
                && blank($validated['refund_reference'] ?? null)
            ) {
                return response()->json([
                    'message' => 'CMI refunds require a back-office refund reference before marking the booking as refunded.',
                ], 422);
            }

            $refundReference = $validated['refund_reference']
                ?? ($booking->payment_provider === PaymentEvent::PROVIDER_CMI
                    ? $this->virtualCmiRefundReference($booking)
                    : $this->manualRefundReference($booking));
            $refundMethod = $validated['refund_method']
                ?? ($booking->payment_provider === PaymentEvent::PROVIDER_CMI ? 'cmi_backoffice' : 'manual');

            $booking->update([
                'payment_status' => Booking::PAYMENT_REFUNDED,
                'payment_gateway_status' => $booking->payment_provider === PaymentEvent::PROVIDER_CMI
                    ? 'refunded'
                    : $booking->payment_gateway_status,
                'refunded_at' => now(),
                'meta' => $booking->appendLifecycleEvent('payment_refunded', [
                    'actor_type' => 'admin',
                    'actor_id' => Auth::id(),
                    'reason' => $validated['reason'] ?? null,
                    'notes' => $validated['notes'] ?? null,
                    'refund_reference' => $refundReference,
                    'refund_method' => $refundMethod,
                    'refunded_amount' => (float) $booking->total_price,
                    'payment_reference' => $booking->payment_reference,
                    'payment_provider' => $booking->payment_provider,
                ]),
            ]);
            $this->auditAdminAction(
                $request,
                'booking_payment_refund',
                $booking,
                'approved',
                'Marked booking payment as refunded'
            );
            $this->recordRefundPaymentEvent($booking, $refundReference, $refundMethod, $validated);
            $this->queuePaymentStatusNotification($booking);

            return new BookingResource($booking->fresh()->load(['bookable', 'user']));
        });
    }

    private function findBookableForBooking(string $type, string $id): Tour|Hotel|Room|Activity|Restaurant|null
    {
        return match ($type) {
            'App\Models\Hotel' => \App\Models\Hotel::query()->where('status', 'active')->find($id),
            'App\Models\Room' => \App\Models\Room::query()
                ->join('hotels', 'rooms.hotel_id', '=', 'hotels.id')
                ->where('rooms.id', $id)
                ->where('hotels.status', 'active')
                ->select('rooms.*')
                ->first(),
            'App\Models\Restaurant' => \App\Models\Restaurant::query()->where('status', 'active')->find($id),
            'App\Models\Tour' => \App\Models\Tour::query()->where('status', 'active')->where('is_available', true)->find($id),
            'App\Models\Activity' => \App\Models\Activity::query()->where('status', 'active')->find($id),
            default => null,
        };
    }

    private function bookingValidationRules(): array
    {
        return [
            'bookable_id' => 'required|uuid',
            'bookable_type' => [
                'required',
                'string',
                Rule::in([
                    'App\Models\Room',
                    'App\Models\Hotel',
                    'App\Models\Restaurant',
                    'App\Models\Tour',
                    'App\Models\Activity',
                ]),
            ],
            'start_date' => 'required|date|after_or_equal:today',
            'end_date' => 'nullable|date|after:start_date',
            'guests_count' => 'required|integer|min:1',
        ];
    }

    private function hasDuplicateActiveBooking(array $validated): bool
    {
        return $this->applyDateRangeOverlap(
            Auth::user()->bookings()
                ->active()
                ->where('bookable_id', $validated['bookable_id'])
                ->where('bookable_type', $validated['bookable_type']),
            $validated
        )
            ->exists();
    }

    private function hasCapacity(array $validated, ?string $excludeBookingId = null): bool
    {
        if (in_array($validated['bookable_type'], [Tour::class, Activity::class, Restaurant::class], true)) {
            return $this->hasGuestCapacity($validated, $excludeBookingId);
        }

        return $this->hasRoomCapacity($validated, $excludeBookingId);
    }

    private function hasGuestCapacity(array $validated, ?string $excludeBookingId = null): bool
    {
        $bookable = $validated['bookable_type']::find($validated['bookable_id']);

        if (! $bookable || ! $bookable->capacity) {
            return true;
        }

        $reservedGuests = $this->applyDateRangeOverlap(
            Booking::active()
                ->where('bookable_id', $validated['bookable_id'])
                ->where('bookable_type', $validated['bookable_type'])
                ->when($excludeBookingId, fn ($query) => $query->whereKeyNot($excludeBookingId)),
            $validated
        )
            // Mutations hold the parent listing lock; the public quote is read-only.
            // PostgreSQL does not allow FOR UPDATE on aggregation queries.
            ->sum('guests_count');

        return ($reservedGuests + (int) $validated['guests_count']) <= (int) $bookable->capacity;
    }

    private function hasRoomCapacity(array $validated, ?string $excludeBookingId = null): bool
    {
        if ($validated['bookable_type'] !== Room::class) {
            return true;
        }

        $room = Room::find($validated['bookable_id']);

        if (! $room || (int) $validated['guests_count'] > (int) $room->capacity) {
            return false;
        }

        return ! $this->applyDateRangeOverlap(
            Booking::active()
                ->where('bookable_id', $validated['bookable_id'])
                ->where('bookable_type', Room::class)
                ->when($excludeBookingId, fn ($query) => $query->whereKeyNot($excludeBookingId)),
            $validated
        )
            ->exists();
    }

    private function applyDateRangeOverlap($query, array $validated)
    {
        $requestedStart = Carbon::parse($validated['start_date'])->toDateString();
        $requestedEnd = $this->endDateForRange($validated)->toDateString();

        return $query
            ->whereDate('start_date', '<', $requestedEnd)
            ->where(function ($rangeQuery) use ($requestedStart, $requestedEnd) {
                $rangeQuery
                    ->whereDate('end_date', '>', $requestedStart)
                    ->orWhere(function ($singleDayQuery) use ($requestedStart, $requestedEnd) {
                        $singleDayQuery
                            ->whereNull('end_date')
                            ->whereDate('start_date', '>=', $requestedStart)
                            ->whereDate('start_date', '<', $requestedEnd);
                    });
            });
    }

    private function confirmationAvailabilityError(Booking $booking)
    {
        if (! $this->bookingResourceIsAvailable($booking)) {
            return response()->json(['message' => 'This listing is no longer available for confirmation.'], 409);
        }

        if (! $this->hasCapacity($this->bookingAvailabilityPayload($booking), $booking->id)) {
            return response()->json(['message' => 'Not enough availability for the requested guest count.'], 409);
        }

        return null;
    }

    private function bookingResourceIsAvailable(Booking $booking): bool
    {
        $bookable = $booking->bookable;

        return match ($booking->bookable_type) {
            Tour::class => $bookable instanceof Tour
                && $bookable->status === 'active'
                && (bool) $bookable->is_available,
            Activity::class => $bookable instanceof Activity
                && $bookable->status === 'active',
            Hotel::class => $bookable instanceof Hotel
                && $bookable->status === 'active',
            Restaurant::class => $bookable instanceof Restaurant
                && $bookable->status === 'active',
            Room::class => $bookable instanceof Room
                && $bookable->hotel
                && $bookable->hotel->status === 'active',
            default => false,
        };
    }

    private function bookingAvailabilityPayload(Booking $booking): array
    {
        return [
            'bookable_id' => $booking->bookable_id,
            'bookable_type' => $booking->bookable_type,
            'start_date' => $booking->start_date,
            'end_date' => $booking->end_date,
            'guests_count' => $booking->guests_count,
        ];
    }

    private function calculateTotalPrice(Tour|Hotel|Room|Activity|Restaurant $bookable, array $validated): float
    {
        $unitPrice = (float) ($bookable->price ?? 0);

        return match (true) {
            $bookable instanceof Tour,
            $bookable instanceof Activity => round($unitPrice * (int) $validated['guests_count'], 2),
            $bookable instanceof Hotel,
            $bookable instanceof Room => round($unitPrice * $this->nights($validated), 2),
            $bookable instanceof Restaurant => (float) ($bookable->deposit_amount ?? 0),
            default => 0.0,
        };
    }

    private function pricingSnapshot(Tour|Hotel|Room|Activity|Restaurant $bookable, array $validated): array
    {
        $nights = $this->nights($validated);

        return [
            'unit_price' => (float) ($bookable->price ?? 0),
            'guests_count' => (int) $validated['guests_count'],
            'nights' => $nights,
            'pricing_model' => match (true) {
                $bookable instanceof Hotel,
                $bookable instanceof Room => 'per_night',
                $bookable instanceof Restaurant => 'table_request',
                default => 'per_guest',
            },
        ];
    }

    private function capacitySnapshot(Tour|Hotel|Room|Activity|Restaurant $bookable, array $validated): array
    {
        if ($bookable instanceof Tour || $bookable instanceof Activity || $bookable instanceof Restaurant) {
            $capacity = $bookable->capacity ? (int) $bookable->capacity : null;
            $reserved = $capacity
                ? (int) $this->applyDateRangeOverlap(
                    Booking::active()
                        ->where('bookable_id', $bookable->id)
                        ->where('bookable_type', $bookable::class),
                    $validated
                )->sum('guests_count')
                : 0;

            return [
                'capacity' => $capacity,
                'reserved_guests' => $reserved,
                'remaining_guests' => $capacity ? max(0, $capacity - $reserved) : null,
                'requested_guests' => (int) $validated['guests_count'],
                'model' => 'shared_guest_capacity',
            ];
        }

        if ($bookable instanceof Room) {
            $isReserved = $this->applyDateRangeOverlap(
                Booking::active()
                    ->where('bookable_id', $bookable->id)
                    ->where('bookable_type', Room::class),
                $validated
            )->exists();

            return [
                'capacity' => (int) $bookable->capacity,
                'reserved_guests' => $isReserved ? (int) $bookable->capacity : 0,
                'remaining_guests' => $isReserved ? 0 : (int) $bookable->capacity,
                'requested_guests' => (int) $validated['guests_count'],
                'model' => 'exclusive_room',
            ];
        }

        return [
            'capacity' => null,
            'reserved_guests' => 0,
            'remaining_guests' => null,
            'requested_guests' => (int) $validated['guests_count'],
            'model' => 'open_request',
        ];
    }

    private function nights(array $validated): int
    {
        if (empty($validated['end_date'])) {
            return 1;
        }

        return max(1, Carbon::parse($validated['start_date'])->diffInDays(Carbon::parse($validated['end_date'])));
    }

    private function endDateForRange(array $validated): Carbon
    {
        return empty($validated['end_date'])
            ? Carbon::parse($validated['start_date'])->addDay()
            : Carbon::parse($validated['end_date']);
    }

    private function manualPaymentReference(Booking $booking): string
    {
        return sprintf('manual-%s-%s', Str::of($booking->id)->before('-'), now()->format('YmdHis'));
    }

    private function manualRefundReference(Booking $booking): string
    {
        return sprintf('refund-%s-%s', Str::of($booking->id)->before('-'), now()->format('YmdHis'));
    }

    private function virtualCmiRefundReference(Booking $booking): string
    {
        return sprintf('CMI-VIRTUAL-REFUND-%s-%s', Str::of($booking->id)->before('-'), now()->format('YmdHis'));
    }

    private function applyAdminBookingSearch($query, string $search)
    {
        $needle = trim($search);
        $isUuid = preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $needle);

        return $query->where(function ($searchQuery) use ($needle, $isUuid) {
            if ($isUuid) {
                $searchQuery->where('id', $needle)
                    ->orWhere('user_id', $needle)
                    ->orWhere('bookable_id', $needle);
            } else {
                $searchQuery
                    ->where('payment_reference', 'like', "%{$needle}%")
                    ->orWhereHas('user', function ($userQuery) use ($needle) {
                        $userQuery->where('name', 'like', "%{$needle}%")
                            ->orWhere('email', 'like', "%{$needle}%");
                    })
                    ->orWhereHasMorph(
                        'bookable',
                        [Tour::class, Room::class, Activity::class, Restaurant::class],
                        function ($bookableQuery, string $type) use ($needle) {
                            $columns = $this->bookableSearchColumns($type);

                            $bookableQuery->where(function ($columnQuery) use ($columns, $needle) {
                                foreach ($columns as $column) {
                                    $columnQuery->orWhere($column, 'like', "%{$needle}%");
                                }
                            });
                        }
                    );
            }
        });
    }

    private function bookableSearchColumns(string $type): array
    {
        return match ($type) {
            Tour::class => ['title', 'description', 'meeting_point'],
            Activity::class => ['title', 'description', 'category'],
            Room::class => ['name', 'description'],
            Restaurant::class => ['name', 'description', 'location', 'cuisine_type'],
            default => ['id'],
        };
    }

    private function adminBookingSummary($query): array
    {
        return [
            'total_bookings' => (clone $query)->count(),
            'pending_count' => (clone $query)->where('status', Booking::STATUS_PENDING)->count(),
            'confirmed_count' => (clone $query)->where('status', Booking::STATUS_CONFIRMED)->count(),
            'unpaid_count' => (clone $query)->where('payment_status', Booking::PAYMENT_UNPAID)->count(),
            'paid_count' => (clone $query)->where('payment_status', Booking::PAYMENT_PAID)->count(),
            'refunded_count' => (clone $query)->where('payment_status', Booking::PAYMENT_REFUNDED)->count(),
            'gross_paid' => (float) (clone $query)
                ->where('payment_status', Booking::PAYMENT_PAID)
                ->sum('total_price'),
            'outstanding_confirmed' => (float) (clone $query)
                ->where('status', Booking::STATUS_CONFIRMED)
                ->where('payment_status', Booking::PAYMENT_UNPAID)
                ->sum('total_price'),
            'refunded_total' => (float) (clone $query)
                ->where('payment_status', Booking::PAYMENT_REFUNDED)
                ->sum('total_price'),
            'payment_review_count' => $this->applyPaymentReviewScope(clone $query)->count(),
        ];
    }

    private function applyPaymentReviewScope($query)
    {
        return $query->where(function ($reviewQuery) {
            $reviewQuery
                ->where(function ($unpaidNearStart) {
                    $unpaidNearStart
                        ->where('status', Booking::STATUS_CONFIRMED)
                        ->where('payment_status', Booking::PAYMENT_UNPAID)
                        ->whereDate('start_date', '<=', today()->addDays(2));
                })
                ->orWhere(function ($paidMissingReference) {
                    $paidMissingReference
                        ->where('payment_status', Booking::PAYMENT_PAID)
                        ->where(function ($referenceQuery) {
                            $referenceQuery
                                ->whereNull('payment_reference')
                                ->orWhere('payment_reference', '');
                        });
                })
                ->orWhere(function ($cmiMissingAuthorization) {
                    $cmiMissingAuthorization
                        ->where('payment_provider', PaymentEvent::PROVIDER_CMI)
                        ->where('payment_status', Booking::PAYMENT_PAID)
                        ->where(function ($authorizationQuery) {
                            $authorizationQuery
                                ->whereNull('payment_authorization_code')
                                ->orWhere('payment_authorization_code', '');
                        });
                })
                ->orWhere(function ($cancelledPaidRefundPending) {
                    $cancelledPaidRefundPending
                        ->where('status', Booking::STATUS_CANCELLED)
                        ->where('payment_status', Booking::PAYMENT_PAID);
                });
        });
    }

    private function filterEnabled(mixed $value): bool
    {
        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }

    private function queueStatusNotification(Booking $booking): void
    {
        $booking->loadMissing('user');

        if ($booking->user?->email) {
            Mail::to($booking->user->email)->queue(new BookingStatusUpdated($booking->fresh(['bookable', 'user'])));
        }
    }

    private function queuePaymentStatusNotification(Booking $booking): void
    {
        $booking->loadMissing('user');

        if ($booking->user?->email) {
            Mail::to($booking->user->email)->queue(new BookingPaymentStatusUpdated($booking->fresh(['bookable', 'user'])));
        }
    }

    private function recordRefundPaymentEvent(Booking $booking, string $refundReference, string $refundMethod, array $validated): void
    {
        PaymentEvent::firstOrCreate(
            [
                'provider' => $booking->payment_provider ?: 'manual',
                'event_id' => $refundReference,
            ],
            [
                'booking_id' => $booking->id,
                'event_type' => 'refund_reconciled',
                'status' => PaymentEvent::STATUS_PROCESSED,
                'payload' => [
                    'booking_id' => $booking->id,
                    'refund_reference' => $refundReference,
                    'refund_method' => $refundMethod,
                    'reason' => $validated['reason'] ?? null,
                    'notes' => $validated['notes'] ?? null,
                    'amount' => (float) $booking->total_price,
                    'payment_reference' => $booking->payment_reference,
                    'virtual' => $booking->payment_provider === PaymentEvent::PROVIDER_CMI
                        && app(\App\Services\CmiPaymentService::class)->environment() === 'mock',
                ],
                'received_at' => now(),
                'processed_at' => now(),
            ]
        );
    }
}
