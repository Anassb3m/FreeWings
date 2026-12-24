<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Blog extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = ['author_id', 'title', 'slug', 'content', 'excerpt', 'category', 'image_urls', 'status', 'publish_date', 'is_featured', 'meta_description'];

    protected $casts = [
        'image_urls' => 'array',
        'is_featured' => 'boolean',
        'publish_date' => 'date',
    ];

    public function author()
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function user()
    {
        return $this->author();
    }

    public function tags()
    {
        return $this->morphToMany(Tag::class, 'taggable');
    }

    public function categories()
    {
        return $this->belongsToMany(Category::class, 'blog_categories')
            ->withTimestamps();
    }

    public function scopeLatest($query)
    {
        return $query->orderBy('created_at', 'desc');
    }

    public function scopePublished($query)
    {
        return $query
            ->where('status', 'published')
            ->where(function ($publishWindow) {
                $publishWindow
                    ->whereNull('publish_date')
                    ->orWhereDate('publish_date', '<=', now()->toDateString());
            });
    }

    public function scopePubliclyVisible($query)
    {
        return $query->published();
    }

    public function scopeFilter($query, $filters)
    {
        if (isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (isset($filters['category'])) {
            $query->where('category', $filters['category']);
        }
        if (isset($filters['author'])) {
            $query->where('author_id', $filters['author']);
        }

        return $query;
    }

    public function moderationLogs()
    {
        return $this->morphMany(ModerationLog::class, 'target');
    }

    // Accessors for computed fields
    public function getReadTimeAttribute()
    {
        return ceil(str_word_count(strip_tags($this->content)) / 200);
    }
}
