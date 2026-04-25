<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tour extends Model
{
    use HasFactory;

    protected $fillable = ['destination_id', 'title', 'description', 'price', 'duration_days', 'is_available', 'capacity', 'meeting_point', 'image_url'];

    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }
    public function reviews()
    {
        return $this->morphMany(Review::class, 'reviewable');
    }
}
