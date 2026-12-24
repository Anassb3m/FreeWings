<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Laravel\Scout\Searchable;
use Spatie\Translatable\HasTranslations;

class Destination extends Model
{
    use HasFactory, HasUuids, Searchable, HasTranslations;

    public array $translatable = [
        'name',
        'description',
        'long_description',
        'highlights',
    ];

    protected $fillable = [
        'name',
        'description',
        'long_description',
        'slug',
        'region',
        'latitude',
        'longitude',
        'image_urls',
        'category',
        'climate',
        'visa_requirements',
        'highlights',
        'activities',
    ];

    protected $casts = [
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
        'image_urls' => 'array',
        'activities' => 'array',
    ];

    protected $appends = ['rating', 'reviews_count'];

    public function activities()
    {
        return $this->hasMany(Activity::class);
    }

    public function tours()
    {
        return $this->hasMany(Tour::class);
    }

    public function hotels()
    {
        return $this->hasMany(Hotel::class);
    }

    public function restaurants()
    {
        return $this->hasMany(Restaurant::class);
    }

    public function reviews()
    {
        return $this->morphMany(Review::class, 'reviewable');
    }

    public function tags()
    {
        return $this->morphToMany(Tag::class, 'taggable');
    }

    // Featured relationships for admin functionality
    public function featuredHotels()
    {
        return $this->belongsToMany(Hotel::class, 'destination_featured_hotels')
            ->withTimestamps();
    }

    public function topActivities()
    {
        return $this->belongsToMany(Activity::class, 'destination_top_activities')
            ->withTimestamps();
    }

    // Scopes for filtering
    public function scopeFilter($query, $filters)
    {
        if (isset($filters['continent'])) {
            $query->where('region', $filters['continent']);
        }
        if (isset($filters['climate'])) {
            $query->where('climate', $filters['climate']);
        }
        if (isset($filters['visa'])) {
            $query->where('visa_requirements', $filters['visa']);
        }

        return $query;
    }

    // Accessors for computed fields
    public function getRatingAttribute()
    {
        return round($this->reviews_avg_rating ?? $this->reviews()->avg('rating') ?? 0, 1);
    }

    public function getReviewsCountAttribute()
    {
        return (int) ($this->attributes['reviews_count'] ?? $this->reviews()->count());
    }

    public function toSearchableArray(): array
    {
        return app(\App\Services\DiscoveryDocumentFactory::class)->destination($this);
    }

    public function searchableAs(): string
    {
        return config('scout.prefix').env('SCOUT_DESTINATIONS_INDEX', 'freewings_destinations');
    }
}
