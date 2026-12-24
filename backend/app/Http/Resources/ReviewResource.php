<?php

namespace App\Http\Resources;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReviewResource extends JsonResource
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
            'user_name' => $this->user?->name ?? 'Anonymous',
            'user_avatar' => $this->user?->avatar,
            'name' => $this->user?->name ?? 'Anonymous',
            'avatar' => $this->user?->avatar,
            'reviewable_type' => $this->reviewable_type,
            'reviewable_id' => $this->reviewable_id,
            'reviewable' => $this->when(
                $this->resource->relationLoaded('reviewable'),
                fn () => $this->reviewableSummary($this->resource->getRelation('reviewable'))
            ),
            'rating' => (float) $this->rating,
            'comment' => $this->content,
            'content' => $this->content,
            'date' => $this->created_at?->diffForHumans(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }

    private function reviewableSummary(?Model $reviewable): ?array
    {
        if (! $reviewable) {
            return null;
        }

        $imageUrls = $reviewable->getAttribute('image_urls') ?? [];

        return [
            'id' => $reviewable->getKey(),
            'type' => $reviewable::class,
            'name' => $reviewable->getAttribute('name'),
            'title' => $reviewable->getAttribute('title'),
            'slug' => $reviewable->getAttribute('slug'),
            'image_urls' => $imageUrls,
            'image_url' => $imageUrls[0] ?? null,
        ];
    }
}
