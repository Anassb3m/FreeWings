<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Professional extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = ['user_id', 'company_name', 'license_number', 'professional_type', 'verification_status', 'verification_document', 'schedule'];

    protected $casts = [
        'schedule' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function tours()
    {
        return $this->hasMany(Tour::class);
    }

    public function isVerified(): bool
    {
        return $this->verification_status === 'verified';
    }

    public function services()
    {
        return $this->belongsToMany(Service::class)
            ->using(ProfessionalService::class)
            ->withPivot(['name', 'description', 'base_price', 'duration_minutes', 'is_active']);
    }

    public function reviews()
    {
        return $this->morphMany(Review::class, 'reviewable');
    }
}
