<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class TourResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'destination' => new DestinationResource($this->whenLoaded('destination')),
            'itinerary' => [
                'title' => $this->title,
                'description' => $this->description,
                'duration' => $this->duration_minutes / 60 . ' hours',
                'category' => ucfirst($this->category)
            ],
            'pricing' => [
                'base' => $this->base_price,
                'tax' => $this->base_price * 0.1,
                'total' => $this->base_price * 1.1
            ],
            'logistics' => [
                'capacity' => $this->capacity,
                'meeting_point' => $this->meeting_point
            ],
            'tags' => TagResource::collection($this->whenLoaded('tags'))
        ];
    }
}

