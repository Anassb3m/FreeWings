<?php

namespace App\Http\Resources;

class ActivityResource extends BaseResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'difficulty_level' => $this->difficulty_level,
            'duration_minutes' => $this->duration_minutes,
            'included' => $this->included,
            'price' => (float) $this->price,
            'base_price' => (float) $this->base_price,
            'capacity' => $this->capacity,
            'equipment_requirements' => $this->equipment_requirements,
            'status' => $this->status,
            'rating' => (float) $this->rating,
            'reviews_count' => (int) $this->reviews_count,
            'image_urls' => $this->imageUrls(),
            'image_url' => $this->primaryImage(),
            'destination' => new DestinationResource($this->whenLoaded('destination')),
            'guides' => $this->whenLoaded('guides'),
            'schedules' => $this->whenLoaded('schedules'),
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
            'created_at' => $this->isoDate($this->created_at),
            'updated_at' => $this->isoDate($this->updated_at),
        ];
    }
}
