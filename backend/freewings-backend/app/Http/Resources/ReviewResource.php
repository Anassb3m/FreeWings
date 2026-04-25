<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ReviewResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'author' => [
                'id' => $this->user_id,
                'name' => $this->user->name,
                'avatar' => $this->user->avatar_url,
                'verified' => $this->is_verified
            ],
            'rating' => $this->rating,
            'content' => $this->comment,
            'reviewable' => $this->when($request->has('include'), [
                'type' => $this->reviewable_type,
                'id' => $this->reviewable_id,
                'name' => $this->reviewable->name
            ]),
            'created_at' => $this->created_at->diffForHumans()
        ];
    }
}

