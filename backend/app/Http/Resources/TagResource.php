<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class TagResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'taggable' => $this->when($request->has('include'), [
                'type' => $this->taggable_type,
                'id' => $this->taggable_id,
            ]),
            'created_at' => $this->created_at->format('M Y'),
        ];
    }
}
