<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Hotel extends Model
{
    use HasFactory;

    protected $fillable = [
        'destination_id', 
        'name', 
        'description', 
        'price_range', 
        'address', 
        'image', 
        'rating', 
        'amenities', 'image_url'
    ];

    // Cast JSON fields
    protected $casts = [
        'amenities' => 'array'
    ];

    // Relationships
    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }

    public function reviews()
    {
        return $this->morphMany(Review::class, 'reviewable');
    }
}
