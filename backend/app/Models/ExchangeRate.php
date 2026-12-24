<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ExchangeRate extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'base_currency',
        'rates',
        'source',
        'source_timestamp',
        'fetched_at',
    ];

    protected $casts = [
        'rates' => 'array',
        'source_timestamp' => 'datetime',
        'fetched_at' => 'datetime',
    ];
}
