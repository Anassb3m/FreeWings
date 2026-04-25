<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class HotelResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'destination' => new DestinationResource($this->whenLoaded('destination')),
            'details' => [
                'name' => $this->name,
                'price_range' => [
                    'min' => $this->price_range['min'] ?? null,
                    'max' => $this->price_range['max'] ?? null
                ],
                'address' => $this->address,
                'amenities' => json_decode($this->amenities, true)
            ],
            'media' => [
                'main_image' => $this->image_url,
                'gallery' => $this->whenLoaded('media')
            ],
            'stats' => [
                'rating' => (float)$this->rating,
                'review_count' => $this->review_count
            ],
            'tags' => TagResource::collection($this->whenLoaded('tags'))
        ];
    }
}

