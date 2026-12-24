<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

abstract class BaseResource extends JsonResource
{
    protected function imageUrls(): array
    {
        return $this->image_urls ?? [];
    }

    protected function primaryImage(?array $urls = null): ?string
    {
        $urls ??= $this->imageUrls();

        return $urls[0] ?? null;
    }

    protected function isoDate($date): ?string
    {
        return $date?->toISOString();
    }

    protected function translationsFor(array $attributes): array
    {
        if (! method_exists($this->resource, 'getTranslations')) {
            return [];
        }

        return collect($attributes)
            ->mapWithKeys(fn (string $attribute) => [$attribute => $this->resource->getTranslations($attribute)])
            ->filter(fn (array $translations) => $translations !== [])
            ->all();
    }
}
