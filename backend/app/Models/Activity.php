<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Activity extends Model
{
    use HasFactory;

    protected $fillable = ['destination_id', 'title', 'description', 'category', 'included', 'duration_minutes', 'price', 'image_url'];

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
}
