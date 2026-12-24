<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ActivitySchedule extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'activity_id',
        'start_time',
        'end_time',
        'max_participants',
    ];

    public function activity()
    {
        return $this->belongsTo(Activity::class);
    }
}
