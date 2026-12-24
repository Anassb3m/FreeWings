<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tag extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'name',
        'slug',
    ];

    public function destinations()
    {
        return $this->morphedByMany(Destination::class, 'taggable');
    }

    public function activities()
    {
        return $this->morphedByMany(Activity::class, 'taggable');
    }
}
