<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

class RestaurantResource extends BaseResource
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
            'name' => $this->name,
            'description' => $this->description,
            'long_description' => $this->long_description ?? $this->description,
            'location' => $this->location,
            'address' => $this->address ?? $this->location,
            'price_range' => $this->price_range,
            'cuisine_type' => $this->cuisine_type,
            'rating' => (float) $this->rating,
            'reviews_count' => (int) $this->reviews_count,
            'status' => $this->status,
            'image_urls' => $this->imageUrls(),
            'image_url' => $this->primaryImage(),
            'phone' => $this->phone,
            'website' => $this->website,
            'features' => $this->features ?? [],
            'hours' => $this->hours ?? [],
            'popular_dishes' => $this->popular_dishes ?? [],
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
            'created_at' => $this->isoDate($this->created_at),
            'updated_at' => $this->isoDate($this->updated_at),
        ];
    }
}
