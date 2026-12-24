<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    use HasFactory, HasUuids;

    public const STATUS_PENDING = 'pending';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_REJECTED = 'rejected';

    public const PAYMENT_UNPAID = 'unpaid';

    public const PAYMENT_PAID = 'paid';

    public const PAYMENT_REFUNDED = 'refunded';

    public const ACTIVE_STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_CONFIRMED,
    ];

    protected $fillable = [
        'user_id',
        'bookable_id',
        'bookable_type',
        'start_date',
        'end_date',
        'guests_count',
        'total_price',
        'status',
        'payment_status',
        'payment_provider',
        'payment_order_id',
        'payment_gateway_status',
        'payment_authorization_code',
        'payment_reference',
        'confirmed_at',
        'rejected_at',
        'cancelled_at',
        'paid_at',
        'refunded_at',
        'meta',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'confirmed_at' => 'datetime',
        'rejected_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'paid_at' => 'datetime',
        'refunded_at' => 'datetime',
        'meta' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function bookable()
    {
        return $this->morphTo();
    }

    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    public function canBeCancelled(): bool
    {
        return in_array($this->status, self::ACTIVE_STATUSES, true)
            && in_array($this->payment_status, [self::PAYMENT_UNPAID, self::PAYMENT_PAID], true)
            && $this->start_date?->greaterThanOrEqualTo(today());
    }

    public function requiresRefundOnCancel(): bool
    {
        return $this->payment_status === self::PAYMENT_PAID;
    }

    public function scopeActive($query)
    {
        return $query->whereIn('status', self::ACTIVE_STATUSES);
    }

    /**
     * Append a timestamped lifecycle event to the booking's meta JSON.
     */
    public function appendLifecycleEvent(string $event, array $payload = []): array
    {
        $meta = $this->meta ?? [];
        $events = $meta['lifecycle_events'] ?? [];
        $events[] = array_filter([
            'event' => $event,
            'at' => now()->toISOString(),
            ...$payload,
        ], fn ($value) => $value !== null);

        return [
            ...$meta,
            'lifecycle_events' => $events,
        ];
    }
}
