<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

class HotelResource extends BaseResource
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
            'destination_id' => $this->destination_id,
            'name' => $this->name,
            'description' => $this->description,
            'long_description' => $this->long_description ?? $this->description,
            'price' => (float) $this->price,
            'address' => $this->address,
            'latitude' => $this->latitude === null ? null : (float) $this->latitude,
            'longitude' => $this->longitude === null ? null : (float) $this->longitude,
            'location' => $this->destination ? $this->destination->name : null,
            'rating' => (float) $this->rating,
            'reviews_count' => (int) $this->reviews_count,
            'status' => $this->status,
            'amenities' => $this->amenities ?? [],
            'image_urls' => $this->imageUrls(),
            'image_url' => $this->primaryImage(),
            'rooms' => RoomResource::collection($this->whenLoaded('rooms')),
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
            'translations' => $this->translationsFor(['name', 'description', 'long_description']),
            'created_at' => $this->isoDate($this->created_at),
            'updated_at' => $this->isoDate($this->updated_at),
        ];
    }
}
