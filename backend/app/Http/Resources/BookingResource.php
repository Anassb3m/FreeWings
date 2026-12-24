<?php

namespace App\Http\Resources;

use App\Models\Activity;
use App\Models\Booking;
use App\Models\Hotel;
use App\Models\PaymentEvent;
use App\Models\Restaurant;
use App\Models\Room;
use App\Models\Tour;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BookingResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'bookable_id' => $this->bookable_id,
            'bookable_type' => $this->bookable_type,
            'bookable' => $this->whenLoaded('bookable', fn () => $this->bookableResource()),
            'user' => new UserResource($this->whenLoaded('user')),
            'status' => $this->status,
            'payment_status' => $this->payment_status,
            'payment_provider' => $this->payment_provider,
            'payment_order_id' => $this->payment_order_id,
            'payment_gateway_status' => $this->payment_gateway_status,
            'payment_authorization_code' => $this->payment_authorization_code,
            'payment_reference' => $this->payment_reference,
            'needs_payment_review' => $this->needsPaymentReview(),
            'payment_review_reason' => $this->paymentReviewReason(),
            'next_action' => $this->nextAction(),
            'next_action_label' => $this->nextActionLabel(),
            'traveler_timeline' => $this->travelerTimeline(),
            'days_until_start' => $this->start_date ? (int) today()->diffInDays($this->start_date, false) : null,
            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'guests_count' => (int) $this->guests_count,
            'total_price' => (float) $this->total_price,
            'confirmed_at' => $this->confirmed_at?->toISOString(),
            'rejected_at' => $this->rejected_at?->toISOString(),
            'cancelled_at' => $this->cancelled_at?->toISOString(),
            'paid_at' => $this->paid_at?->toISOString(),
            'refunded_at' => $this->refunded_at?->toISOString(),
            'meta' => $this->meta ?? [],
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }

    private function bookableResource(): mixed
    {
        return match ($this->bookable_type) {
            Tour::class => new TourResource($this->bookable),
            Hotel::class => new HotelResource($this->bookable),
            Room::class => new RoomResource($this->bookable),
            Activity::class => new ActivityResource($this->bookable),
            Restaurant::class => new RestaurantResource($this->bookable),
            default => $this->bookable,
        };
    }

    private function needsPaymentReview(): bool
    {
        return $this->paymentReviewReason() !== null;
    }

    private function paymentReviewReason(): ?string
    {
        if (
            $this->status === Booking::STATUS_CANCELLED
            && $this->payment_status === Booking::PAYMENT_PAID
        ) {
            return 'Cancelled paid booking is waiting for refund reconciliation';
        }

        if (
            $this->status === Booking::STATUS_CONFIRMED
            && $this->payment_status === Booking::PAYMENT_UNPAID
            && $this->start_date
            && $this->start_date->lessThanOrEqualTo(today()->addDays(2))
        ) {
            return 'Confirmed booking is unpaid near start date';
        }

        if (
            $this->payment_status === Booking::PAYMENT_PAID
            && blank($this->payment_reference)
        ) {
            return 'Paid booking is missing payment reference';
        }

        if (
            $this->payment_provider === PaymentEvent::PROVIDER_CMI
            && $this->payment_status === Booking::PAYMENT_PAID
            && blank($this->payment_authorization_code)
        ) {
            return 'CMI paid booking is missing authorization code';
        }

        if (
            $this->payment_status === Booking::PAYMENT_REFUNDED
            && blank($this->latestRefundReference())
        ) {
            return 'Refunded booking is missing refund reference';
        }

        return null;
    }

    private function latestRefundReference(): ?string
    {
        $events = $this->meta['lifecycle_events'] ?? [];

        foreach (array_reverse($events) as $event) {
            if (($event['event'] ?? null) === 'payment_refunded') {
                return $event['refund_reference'] ?? null;
            }
        }

        return null;
    }

    private function nextAction(): string
    {
        if ($this->status === Booking::STATUS_PENDING) {
            return 'await_partner_confirmation';
        }

        if ($this->status === Booking::STATUS_CANCELLED && $this->payment_status === Booking::PAYMENT_PAID) {
            return 'refund_pending';
        }

        if ($this->status === Booking::STATUS_REJECTED) {
            return 'request_alternative';
        }

        if ($this->status === Booking::STATUS_CANCELLED) {
            return 'booking_cancelled';
        }

        if ($this->payment_status === Booking::PAYMENT_REFUNDED) {
            return 'refund_reconciled';
        }

        if ($this->status === Booking::STATUS_CONFIRMED && $this->payment_status === Booking::PAYMENT_UNPAID && (float) $this->total_price <= 0) {
            return 'no_payment_required';
        }

        if ($this->status === Booking::STATUS_CONFIRMED && $this->payment_status === Booking::PAYMENT_UNPAID) {
            return 'pay_with_cmi';
        }

        if ($this->payment_status === Booking::PAYMENT_PAID && $this->start_date?->isFuture()) {
            return 'prepare_for_trip';
        }

        if ($this->status === Booking::STATUS_COMPLETED) {
            return 'leave_review';
        }

        return 'monitor_booking';
    }

    private function nextActionLabel(): string
    {
        return match ($this->nextAction()) {
            'await_partner_confirmation' => 'Checking live availability',
            'pay_with_cmi' => 'Pay securely with CMI',
            'no_payment_required' => 'Reservation confirmed',
            'prepare_for_trip' => 'Prepare for your trip',
            'refund_pending' => 'Refund pending',
            'refund_reconciled' => 'Refund reconciled',
            'request_alternative' => 'Request an alternative',
            'booking_cancelled' => 'Booking cancelled',
            'leave_review' => 'Leave a review',
            default => 'Monitor booking',
        };
    }

    private function travelerTimeline(): array
    {
        $confirmed = $this->status === Booking::STATUS_CONFIRMED
            || $this->payment_status === Booking::PAYMENT_PAID
            || $this->status === Booking::STATUS_COMPLETED;
        $noPaymentRequired = $this->status === Booking::STATUS_CONFIRMED
            && $this->payment_status === Booking::PAYMENT_UNPAID
            && (float) $this->total_price <= 0;
        $paid = $this->payment_status === Booking::PAYMENT_PAID
            || $this->payment_status === Booking::PAYMENT_REFUNDED
            || $noPaymentRequired;
        $closed = in_array($this->status, [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED], true);

        return [
            [
                'key' => 'request',
                'label' => 'Availability reserved',
                'status' => 'complete',
                'description' => 'FreeWings checked live capacity and reserved your dates with a price snapshot.',
            ],
            [
                'key' => 'confirmation',
                'label' => 'Instant confirmation',
                'status' => $closed ? 'blocked' : ($confirmed ? 'complete' : 'current'),
                'description' => $closed
                    ? 'This request is no longer active.'
                    : 'Available inventory is confirmed immediately, so payment can open without partner approval.',
            ],
            [
                'key' => 'payment',
                'label' => 'CMI payment',
                'status' => $closed ? 'blocked' : ($paid ? 'complete' : ($confirmed ? 'current' : 'pending')),
                'description' => $noPaymentRequired
                    ? 'No online payment is required for this reservation.'
                    : ($paid
                    ? 'Payment reference and gateway status are saved for reconciliation.'
                    : 'CMI checkout is ready as soon as the reservation is confirmed.'),
            ],
            [
                'key' => 'experience',
                'label' => 'Experience day',
                'status' => $this->status === Booking::STATUS_COMPLETED ? 'complete' : ($paid ? 'current' : 'pending'),
                'description' => 'Your dashboard remains the source of truth for status and support.',
            ],
        ];
    }
}
