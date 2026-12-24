<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

class TourResource extends BaseResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->title,
            'title' => $this->title,
            'description' => $this->description,
            'long_description' => $this->description,
            'destination_id' => $this->destination_id,
            'professional_id' => $this->professional_id,
            'price' => (float) $this->price,
            'rating' => (float) $this->rating,
            'reviews_count' => (int) $this->reviews_count,
            'duration_days' => $this->duration_days,
            'capacity' => $this->capacity,
            'meeting_point' => $this->meeting_point,
            'latitude' => $this->latitude === null ? null : (float) $this->latitude,
            'longitude' => $this->longitude === null ? null : (float) $this->longitude,
            'status' => $this->status,
            'image_urls' => $this->imageUrls(),
            'image_url' => $this->primaryImage(),
            'location' => $this->destination ? $this->destination->name : null,
            'destination' => new DestinationResource($this->whenLoaded('destination')),
            'professional' => new ProfessionalResource($this->whenLoaded('professional')),
            'itinerary' => $this->itinerary ?? [],
            'included' => $this->included ?? [],
            'not_included' => $this->not_included ?? [],
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
            'translations' => $this->translationsFor(['title', 'description', 'meeting_point']),
            'created_at' => $this->isoDate($this->created_at),
            'updated_at' => $this->isoDate($this->updated_at),
        ];
    }
}
