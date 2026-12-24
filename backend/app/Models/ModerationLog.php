<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ModerationLog extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'action_type',
        'target_id',
        'target_type',
        'moderator_id',
        'status',
        'notes',
        'ip_address',
        'user_agent',
    ];

    protected $casts = [
        'action_type' => 'string',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    // Relationships
    public function target()
    {
        return $this->morphTo();
    }

    public function moderator()
    {
        return $this->belongsTo(User::class, 'moderator_id');
    }
}
