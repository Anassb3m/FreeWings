<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class ProfessionalService extends Pivot
{
    protected $table = 'professional_services';
    
    protected $fillable = [
        'professional_id', 
        'service_id', 
        'name', 
        'description', 
        'base_price', 
        'duration_minutes', 
        'is_active'
    ];
}
