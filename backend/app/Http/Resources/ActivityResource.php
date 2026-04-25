<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ActivityResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'destination' => new DestinationResource($this->whenLoaded('destination')),
            'details' => [
                'title' => $this->title,
                'category' => $this->category,
                'duration' => $this->duration_minutes,
                'included' => $this->included_items
            ],
            'pricing' => [
                'base' => $this->base_price,
                'formatted' => '$' . number_format($this->base_price, 2) 
            ],
            'status' => $this->is_active,
            'media' => [
                'image' => $this->image_url
            ],
            'tags' => TagResource::collection($this->whenLoaded('tags'))
        ];
    }
}

