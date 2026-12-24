<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\User;

class Activity extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = ['destination_id', 'title', 'description', 'category', 'included', 'duration_minutes', 'price', 'image_urls', 'difficulty_level', 'base_price', 'capacity', 'equipment_requirements', 'status'];

    protected $casts = [
        'included' => 'array',
        'image_urls' => 'array',
        'equipment_requirements' => 'array',
    ];

    protected $appends = ['rating', 'reviews_count'];

    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }

    public function tags()
    {
        return $this->morphToMany(Tag::class, 'taggable');
    }

    public function reviews()
    {
        return $this->morphMany(Review::class, 'reviewable');
    }



    public function schedules()
    {
        return $this->hasMany(ActivitySchedule::class);
    }

    public function guides()
    {
        return $this->belongsToMany(User::class, 'activity_guides')->withTimestamps();
    }

    public function scopeFilter($query, $filters)
    {
        if (isset($filters['type'])) {
            $query->where('category', $filters['type']);
        }
        if (isset($filters['difficulty'])) {
            $query->where('difficulty_level', $filters['difficulty']);
        }
        if (isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        return $query;
    }

    public function scopePubliclyVisible($query)
    {
        return $query->where('status', 'active');
    }

    // Accessors for computed fields
    public function getBookingStatsAttribute()
    {
        return [
            'total' => $this->bookings()->count(),
            'this_month' => $this->bookings()->where('created_at', '>=', now()->startOfMonth())->count(),
        ];
    }

    public function getCapacityUtilizationAttribute()
    {
        $bookings = $this->bookings()->where('status', 'confirmed')->get();
        if ($bookings->isEmpty() || ! $this->capacity) {
            return 0;
        }

        $totalGuests = $bookings->sum('guests_count');
        $totalCapacity = $this->capacity * $bookings->count();

        return round(($totalGuests / $totalCapacity) * 100);
    }

    public function getSafetyRatingAttribute()
    {
        return $this->getRatingAttribute();
    }

    public function getRatingAttribute()
    {
        return round($this->reviews_avg_rating ?? $this->reviews()->avg('rating') ?? 5.0, 1);
    }

    public function getReviewsCountAttribute()
    {
        return (int) ($this->attributes['reviews_count'] ?? $this->reviews()->count());
    }

    public function bookings()
    {
        return $this->morphMany(Booking::class, 'bookable');
    }
}
