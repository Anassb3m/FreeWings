<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class BlogResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'author' => new AuthorResource($this->whenLoaded('author')),
            'tags' => $this->whenLoaded('tags', function() {
                return $this->tags->pluck('name');
            }),
            'content' => $this->when($request->is('*/blogs/*'), $this->content),
        ];
    }
}

