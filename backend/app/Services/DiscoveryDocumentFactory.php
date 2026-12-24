<?php

namespace App\Services;

use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Tour;
use Illuminate\Database\Eloquent\Model;

class DiscoveryDocumentFactory
{
    public function destination(Destination $destination): array
    {
        return $this->baseDocument($destination, 'destination', [
            'name' => $destination->name,
            'title' => $destination->name,
            'description' => $destination->description,
            'long_description' => $destination->long_description,
            'region' => $destination->region,
            'category' => $destination->category,
            'highlights' => $destination->highlights,
            'activities' => $destination->activities ?? [],
            'rating' => (float) $destination->rating,
            'reviews_count' => (int) $destination->reviews_count,
            'status' => 'active',
            'route' => "/destinations/{$destination->id}",
            'latitude' => $this->floatOrNull($destination->latitude),
            'longitude' => $this->floatOrNull($destination->longitude),
        ]);
    }

    public function hotel(Hotel $hotel): array
    {
        return $this->baseDocument($hotel, 'hotel', [
            'destination_id' => $hotel->destination_id,
            'destination_name' => $hotel->destination?->name,
            'region' => $hotel->destination?->region,
            'name' => $hotel->name,
            'title' => $hotel->name,
            'description' => $hotel->description,
            'long_description' => $hotel->long_description,
            'address' => $hotel->address,
            'category' => 'Riad & hotel',
            'amenities' => $hotel->amenities ?? [],
            'amenity_count' => count($hotel->amenities ?? []),
            'stars' => $hotel->stars,
            'price' => $this->floatOrNull($hotel->price),
            'rating' => (float) $hotel->rating,
            'reviews_count' => (int) $hotel->reviews_count,
            'status' => $hotel->status,
            'route' => "/hotels/{$hotel->id}",
            'latitude' => $this->floatOrNull($hotel->latitude),
            'longitude' => $this->floatOrNull($hotel->longitude),
        ]);
    }

    public function tour(Tour $tour): array
    {
        return $this->baseDocument($tour, 'tour', [
            'destination_id' => $tour->destination_id,
            'professional_id' => $tour->professional_id,
            'destination_name' => $tour->destination?->name,
            'region' => $tour->destination?->region,
            'name' => $tour->title,
            'title' => $tour->title,
            'description' => $tour->description,
            'meeting_point' => $tour->meeting_point,
            'category' => 'Guided experience',
            'duration_days' => $tour->duration_days,
            'capacity' => $tour->capacity,
            'price' => $this->floatOrNull($tour->price),
            'rating' => (float) $tour->rating,
            'reviews_count' => (int) $tour->reviews_count,
            'status' => $tour->status,
            'is_available' => (bool) $tour->is_available,
            'route' => "/tours/{$tour->id}",
            'latitude' => $this->floatOrNull($tour->latitude),
            'longitude' => $this->floatOrNull($tour->longitude),
        ]);
    }

    private function baseDocument(Model $model, string $type, array $attributes): array
    {
        $latitude = $attributes['latitude'] ?? null;
        $longitude = $attributes['longitude'] ?? null;
        $imageUrls = $this->imageUrls($model->getAttribute('image_urls'));

        return array_filter([
            ...$attributes,
            'uid' => "{$type}:{$model->getKey()}",
            'type' => $type,
            'id' => (string) $model->getKey(),
            'image_urls' => $imageUrls,
            'image_url' => $imageUrls[0] ?? null,
            'created_at' => $model->created_at?->toISOString(),
            'updated_at' => $model->updated_at?->toISOString(),
            '_geo' => $latitude === null || $longitude === null ? null : [
                'lat' => $latitude,
                'lng' => $longitude,
            ],
        ], fn ($value) => $value !== null);
    }

    private function imageUrls(mixed $value): array
    {
        if (is_array($value)) {
            return array_values(array_filter($value));
        }

        return [];
    }

    private function floatOrNull(mixed $value): ?float
    {
        return $value === null ? null : (float) $value;
    }
}
