<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Professional extends Model
{
    use HasFactory;

    protected $fillable = ['user_id', 'company_name', 'license_number', 'type', 'verification_status', 'verification_document', 'schedule'];
    
    protected $casts = [
        'schedule' => 'array'
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function tours()
    {
        return $this->hasMany(Tour::class);
    }

    public function services()
    {
        return $this->belongsToMany(Service::class)
            ->using(ProfessionalService::class)
            ->withPivot(['description', 'price', 'duration_minutes', 'is_active']);
    }

    public function reviews()
    {
        return $this->morphMany(Review::class, 'reviewable');
    }
}
