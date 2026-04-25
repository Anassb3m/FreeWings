<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'category', 'image_url'];

    public function professionals()
    {
        return $this->belongsToMany(Professional::class)
            ->using(ProfessionalService::class)
            ->withPivot(['description', 'price', 'duration_minutes']);
    }

    public function scopeByCategory($query, $category)
    {
        return $query->where('category', $category);
    }
}
