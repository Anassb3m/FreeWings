<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class DestinationResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'geo' => [
                'location' => $this->location,
                'coordinates' => [
                    'lat' => $this->latitude,
                    'lng' => $this->longitude
                ],
                'region' => $this->region
            ],
            'status' => $this->is_available,
            'capacity' => $this->whenNotNull($this->capacity),
            'meeting_point' => $this->meeting_point,
            'media' => [
                'image' => $this->image_url,
                'thumbnail' => $this->thumbnail_url
            ],
            'tags' => TagResource::collection($this->whenLoaded('tags')),
            'statistics' => [
                'rating' => (float)$this->rating,
                'review_count' => $this->review_count
            ]
        ];
    }
}

