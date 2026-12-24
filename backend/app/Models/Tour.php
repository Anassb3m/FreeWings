<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Laravel\Scout\Searchable;
use Spatie\Translatable\HasTranslations;

class Tour extends Model
{
    use HasFactory, HasUuids, Searchable, HasTranslations;

    public array $translatable = [
        'title',
        'description',
        'meeting_point',
    ];

    protected $fillable = ['destination_id', 'professional_id', 'title', 'description', 'price', 'rating', 'duration', 'duration_days', 'capacity', 'meeting_point', 'latitude', 'longitude', 'image_urls', 'is_featured', 'is_available', 'status'];

    protected $casts = [
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
        'image_urls' => 'array',
    ];

    protected $appends = ['rating', 'reviews_count', 'duration_days'];

    public function getDurationDaysAttribute(): int
    {
        return (int) ($this->attributes['duration'] ?? 1);
    }

    public function setDurationDaysAttribute($value): void
    {
        $this->attributes['duration'] = $value;
    }

    public function professional()
    {
        return $this->belongsTo(Professional::class);
    }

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
        return $query
            ->where('status', 'active')
            ->where('is_available', true);
    }

    public function getRatingAttribute()
    {
        return round($this->reviews_avg_rating ?? $this->reviews()->avg('rating') ?? $this->attributes['rating'] ?? 0, 1);
    }

    public function getReviewsCountAttribute()
    {
        return (int) ($this->attributes['reviews_count'] ?? $this->reviews()->count());
    }

    public function toSearchableArray(): array
    {
        return app(\App\Services\DiscoveryDocumentFactory::class)->tour($this->loadMissing(['destination', 'professional']));
    }

    public function searchableAs(): string
    {
        return config('scout.prefix').env('SCOUT_TOURS_INDEX', 'freewings_tours');
    }
}
