<?php

namespace App\Http\Resources;

use App\Models\Activity;
use App\Models\Blog;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Restaurant;
use App\Models\Tour;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FavoriteResource extends JsonResource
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
            'user_id' => $this->user_id,
            'favorable_id' => $this->favorable_id,
            'favorable_type' => $this->favorable_type,
            'favorable' => $this->whenLoaded('favorable', fn () => $this->favorableResource()),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }

    private function favorableResource(): mixed
    {
        return match ($this->favorable_type) {
            Destination::class => new DestinationResource($this->favorable),
            Hotel::class => new HotelResource($this->favorable),
            Tour::class => new TourResource($this->favorable),
            Restaurant::class => new RestaurantResource($this->favorable),
            Activity::class => new ActivityResource($this->favorable),
            Blog::class => new BlogResource($this->favorable),
            default => $this->favorable,
        };
    }
}
