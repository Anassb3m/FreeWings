<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Review extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = ['user_id', 'reviewable_id', 'reviewable_type', 'rating', 'content'];

    protected $appends = ['comment'];

    public function getCommentAttribute(): ?string
    {
        return $this->content;
    }

    public function setCommentAttribute(?string $value): void
    {
        $this->attributes['content'] = $value;
    }

    public function reviewable()
    {
        return $this->morphTo();
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
