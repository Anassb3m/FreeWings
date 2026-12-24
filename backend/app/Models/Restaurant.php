<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Restaurant extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'destination_id',
        'name',
        'description',
        'location',
        'price_range',
        'cuisine_type',
        'capacity',
        'deposit_amount',
        'opening_hours',
        'image_urls',
        'status',
    ];

    protected $casts = [
        'image_urls' => 'array',
    ];

    protected $appends = ['rating', 'reviews_count'];

    // Relationships
    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }

    public function reviews()
    {
        return $this->morphMany(Review::class, 'reviewable');
    }

    public function bookings()
    {
        return $this->morphMany(Booking::class, 'bookable');
    }

    public function scopePubliclyVisible($query)
    {
        return $query->where('status', 'active');
    }

    public function getRatingAttribute()
    {
        return round($this->reviews_avg_rating ?? $this->reviews()->avg('rating') ?? 0, 1);
    }

    public function getReviewsCountAttribute()
    {
        return (int) ($this->attributes['reviews_count'] ?? $this->reviews()->count());
    }
}
