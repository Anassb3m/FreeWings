<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

class DestinationResource extends BaseResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $activityHighlights = $this->resource->getAttributeValue('activities') ?? [];

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'long_description' => $this->long_description ?? $this->description,
            'slug' => $this->slug,
            'region' => $this->region,
            'latitude' => (float) $this->latitude,
            'longitude' => (float) $this->longitude,
            'image_urls' => $this->imageUrls(),
            'image_url' => $this->primaryImage(),
            'rating' => (float) $this->rating,
            'reviews_count' => (int) $this->reviews_count,
            'category' => $this->category,
            'climate' => $this->climate,
            'activities' => $this->relationLoaded('activities')
                ? ActivityResource::collection($this->resource->getRelation('activities'))
                : $activityHighlights,
            'activity_highlights' => $activityHighlights,
            'visa_requirements' => $this->visa_requirements,
            'highlights' => $this->highlights,
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
            'hotels' => HotelResource::collection($this->whenLoaded('hotels')),
            'restaurants' => RestaurantResource::collection($this->whenLoaded('restaurants')),
            'tours' => TourResource::collection($this->whenLoaded('tours')),
            'translations' => $this->translationsFor(['name', 'description', 'long_description', 'highlights']),
            'nearby_destinations' => self::collection($this->whenLoaded('nearbyDestinations')),
            'created_at' => $this->isoDate($this->created_at),
            'updated_at' => $this->isoDate($this->updated_at),
        ];
    }
}
