<?php

namespace App\Http\Resources;

use App\Models\PaymentEvent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentEventResource extends JsonResource
{
    private const STALE_RECEIVED_MINUTES = 15;

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'provider' => $this->provider,
            'event_id' => $this->event_id,
            'booking_id' => $this->booking_id,
            'booking' => new BookingResource($this->whenLoaded('booking')),
            'event_type' => $this->event_type,
            'status' => $this->status,
            'needs_review' => $this->needsReview(),
            'review_reason' => $this->reviewReason(),
            'age_minutes' => $this->received_at ? (int) $this->received_at->diffInMinutes(now()) : null,
            'payload' => $this->payload ?? [],
            'received_at' => $this->received_at?->toISOString(),
            'processed_at' => $this->processed_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }

    private function needsReview(): bool
    {
        return $this->reviewReason() !== null;
    }

    private function reviewReason(): ?string
    {
        if ($this->status === PaymentEvent::STATUS_FAILED) {
            return 'Payment event failed processing';
        }

        if ($this->status === PaymentEvent::STATUS_IGNORED) {
            return $this->booking_id
                ? 'Payment event was ignored after booking reconciliation'
                : 'Payment event could not be matched to a booking';
        }

        if (
            $this->status === PaymentEvent::STATUS_RECEIVED
            && $this->received_at
            && $this->received_at->lessThanOrEqualTo(now()->subMinutes(self::STALE_RECEIVED_MINUTES))
        ) {
            return 'Payment event has not been processed within 15 minutes';
        }

        return null;
    }
}
