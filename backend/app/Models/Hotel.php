<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Laravel\Scout\Searchable;
use Spatie\Translatable\HasTranslations;

class Hotel extends Model
{
    use HasFactory, HasUuids, Searchable, HasTranslations;

    public array $translatable = [
        'name',
        'description',
        'long_description',
    ];

    protected $fillable = [
        'destination_id',
        'name',
        'description',
        'long_description',
        'price',
        'address',
        'latitude',
        'longitude',
        'stars',
        'amenities',
        'image_urls',
        'status',
    ];

    // Cast JSON fields
    protected $casts = [
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
        'amenities' => 'array',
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

    public function rooms()
    {
        return $this->hasMany(Room::class);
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
        return round($this->reviews_avg_rating ?? $this->reviews()->avg('rating') ?? $this->stars ?? 0, 1);
    }

    public function getReviewsCountAttribute()
    {
        return (int) ($this->attributes['reviews_count'] ?? $this->reviews()->count());
    }

    public function toSearchableArray(): array
    {
        return app(\App\Services\DiscoveryDocumentFactory::class)->hotel($this->loadMissing('destination'));
    }

    public function searchableAs(): string
    {
        return config('scout.prefix').env('SCOUT_HOTELS_INDEX', 'freewings_hotels');
    }
}
