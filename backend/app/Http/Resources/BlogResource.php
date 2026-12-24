<?php

namespace App\Http\Resources;

class BlogResource extends BaseResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'author_id' => $this->author_id,
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'content' => $this->content,
            'author' => new UserResource($this->whenLoaded('author')),
            'category' => $this->category,
            'status' => $this->status,
            'publish_date' => $this->publish_date,
            'is_featured' => (bool) $this->is_featured,
            'meta_description' => $this->meta_description,
            'image_urls' => $this->imageUrls(),
            'image_url' => $this->primaryImage(),
            'categories' => $this->whenLoaded('categories'),
            'tags' => $this->whenLoaded('tags'),
            'created_at' => $this->isoDate($this->created_at),
            'updated_at' => $this->isoDate($this->updated_at),
        ];
    }
}
