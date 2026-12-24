<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'category', 'description', 'image_url'];

    public function professionals()
    {
        return $this->belongsToMany(Professional::class)
            ->using(ProfessionalService::class)
            ->withPivot(['name', 'description', 'base_price', 'duration_minutes', 'is_active']);
    }

    public function scopeByCategory($query, $category)
    {
        return $query->where('category', $category);
    }
}
