<?php

namespace App\Services;

use App\Http\Resources\DestinationResource;
use App\Http\Resources\HotelResource;
use App\Http\Resources\TourResource;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Tour;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Meilisearch\Client;
use Throwable;

class DiscoverySearchService
{
    private const DEFAULT_TYPES = ['destinations', 'hotels', 'tours'];

    public function search(array $validated, Request $request): array
    {
        $startedAt = microtime(true);
        $types = $this->types($validated['types'] ?? null);
        $bounds = $this->bounds($validated);
        $query = trim((string) ($validated['q'] ?? ''));
        $perType = (int) ($validated['per_type'] ?? config('discovery.per_type_default', 24));
        $center = $this->center($validated, $bounds);
        $filters = $this->filters($validated);
        $sort = (string) ($validated['sort'] ?? 'recommended');
        $clusterPrecision = (int) ($validated['cluster_precision'] ?? config('discovery.cluster_precision', 3));

        if ($this->usesMeilisearch()) {
            $indexedResults = $this->searchMeilisearch($query, $types, $bounds, $center, $perType, $filters, $sort, $request);

            if ($indexedResults !== null) {
                return $this->payload('meilisearch', $query, $bounds, $center, $perType, $indexedResults['results'], $filters, $sort, $clusterPrecision, $startedAt, $indexedResults['facets'] ?? []);
            }
        }

        $engine = $this->usesMeilisearch() ? 'database-fallback' : 'database';
        $results = $this->searchDatabase($query, $types, $bounds, $center, $perType, $filters, $sort, $request);

        return $this->payload($engine, $query, $bounds, $center, $perType, $results, $filters, $sort, $clusterPrecision, $startedAt);
    }

    private function usesMeilisearch(): bool
    {
        return config('discovery.engine') === 'meilisearch';
    }

    private function searchMeilisearch(
        string $query,
        array $types,
        ?array $bounds,
        ?array $center,
        int $perType,
        array $filters,
        string $sort,
        Request $request
    ): ?array {
        try {
            $index = (new Client(
                (string) config('discovery.meilisearch.host'),
                config('discovery.meilisearch.key') ?: null
            ))->index((string) config('discovery.meilisearch.index'));

            $result = $index->search($query, [
                'filter' => $this->meilisearchFilters($types, $bounds, $filters),
                'limit' => $perType * max(1, count($types)) * (int) config('discovery.meilisearch.search_limit_multiplier', 3),
                'sort' => $this->meilisearchSort($center, $sort),
                'facets' => ['type', 'region', 'category', 'amenities', 'stars'],
                'attributesToRetrieve' => ['id', 'type'],
            ]);

            return [
                'results' => $this->hydrateMeilisearchHits($this->hits($result), $types, $perType, $request),
                'facets' => $this->meilisearchFacets($result),
            ];
        } catch (Throwable $e) {
            Log::warning('Discovery Meilisearch unavailable, using database fallback.', [
                'exception' => $e::class,
                'message' => $e->getMessage(),
            ]);

            return null;
        }
    }

    private function searchDatabase(
        string $query,
        array $types,
        ?array $bounds,
        ?array $center,
        int $perType,
        array $filters,
        string $sort,
        Request $request
    ): array {
        $results = [];

        if (in_array('destinations', $types, true)) {
            $destinations = Destination::query()
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->when($query !== '', fn (Builder $builder) => $this->destinationText($builder, $query))
                ->when($bounds, fn (Builder $builder) => $this->withinBounds($builder, $bounds))
                ->when($filters['region'], fn (Builder $builder) => $builder->where('region', $filters['region']))
                ->when($filters['category'], fn (Builder $builder) => $builder->where('category', $filters['category']))
                ->limit($this->databaseFetchLimit($perType))
                ->get();

            $results['destinations'] = $this->filterByRating($this->sortResults($destinations, $center, $sort), $filters['min_rating'])
                ->take($perType)
                ->values()
                ->pipe(fn ($items) => DestinationResource::collection($items)->resolve($request));
        }

        if (in_array('hotels', $types, true)) {
            $hotels = Hotel::query()
                ->publiclyVisible()
                ->with(['destination'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->whereNotNull('latitude')
                ->whereNotNull('longitude')
                ->when($query !== '', fn (Builder $builder) => $this->hotelText($builder, $query))
                ->when($bounds, fn (Builder $builder) => $this->withinBounds($builder, $bounds))
                ->when($filters['max_price'] !== null, fn (Builder $builder) => $builder->where('price', '<=', $filters['max_price']))
                ->when($filters['min_stars'] !== null, fn (Builder $builder) => $builder->where('stars', '>=', $filters['min_stars']))
                ->when($filters['region'], fn (Builder $builder) => $builder->whereHas('destination', fn (Builder $destination) => $destination->where('region', $filters['region'])))
                ->when($filters['category'], fn (Builder $builder) => $builder->whereHas('destination', fn (Builder $destination) => $destination->where('category', $filters['category'])))
                ->when($filters['amenities'] !== [], fn (Builder $builder) => $this->whereJsonContainsAny($builder, 'amenities', $filters['amenities']))
                ->limit($this->databaseFetchLimit($perType))
                ->get();

            $results['hotels'] = $this->filterByRating($this->sortResults($hotels, $center, $sort), $filters['min_rating'])
                ->take($perType)
                ->values()
                ->pipe(fn ($items) => HotelResource::collection($items)->resolve($request));
        }

        if (in_array('tours', $types, true)) {
            $tours = Tour::query()
                ->publiclyVisible()
                ->with(['destination', 'professional'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->whereNotNull('latitude')
                ->whereNotNull('longitude')
                ->when($query !== '', fn (Builder $builder) => $this->tourText($builder, $query))
                ->when($bounds, fn (Builder $builder) => $this->withinBounds($builder, $bounds))
                ->when($filters['max_price'] !== null, fn (Builder $builder) => $builder->where('price', '<=', $filters['max_price']))
                ->when($filters['max_duration'] !== null, fn (Builder $builder) => $builder->where('duration', '<=', $filters['max_duration']))
                ->when($filters['region'], fn (Builder $builder) => $builder->whereHas('destination', fn (Builder $destination) => $destination->where('region', $filters['region'])))
                ->when($filters['category'], fn (Builder $builder) => $builder->whereHas('destination', fn (Builder $destination) => $destination->where('category', $filters['category'])))
                ->limit($this->databaseFetchLimit($perType))
                ->get();

            $results['tours'] = $this->filterByRating($this->sortResults($tours, $center, $sort), $filters['min_rating'])
                ->take($perType)
                ->values()
                ->pipe(fn ($items) => TourResource::collection($items)->resolve($request));
        }

        return $results;
    }

    private function hydrateMeilisearchHits(array $hits, array $types, int $perType, Request $request): array
    {
        $idsByType = collect($hits)
            ->filter(fn (array $hit) => isset($hit['type'], $hit['id']))
            ->groupBy('type')
            ->map(fn (Collection $items) => $items->pluck('id')->unique()->take($perType)->values());

        $results = [];

        if (in_array('destinations', $types, true)) {
            $results['destinations'] = $this->resourceForOrderedIds(
                Destination::query()->withAvg('reviews', 'rating')->withCount('reviews'),
                $idsByType->get('destination', collect())->all(),
                DestinationResource::class,
                $request
            );
        }

        if (in_array('hotels', $types, true)) {
            $results['hotels'] = $this->resourceForOrderedIds(
                Hotel::query()->publiclyVisible()->with(['destination'])->withAvg('reviews', 'rating')->withCount('reviews'),
                $idsByType->get('hotel', collect())->all(),
                HotelResource::class,
                $request
            );
        }

        if (in_array('tours', $types, true)) {
            $results['tours'] = $this->resourceForOrderedIds(
                Tour::query()->publiclyVisible()->with(['destination', 'professional'])->withAvg('reviews', 'rating')->withCount('reviews'),
                $idsByType->get('tour', collect())->all(),
                TourResource::class,
                $request
            );
        }

        return $results;
    }

    private function resourceForOrderedIds(Builder $query, array $ids, string $resourceClass, Request $request): array
    {
        if ($ids === []) {
            return [];
        }

        $models = $query->whereIn('id', $ids)->get()->keyBy('id');
        $ordered = collect($ids)->map(fn ($id) => $models->get($id))->filter()->values();

        return $resourceClass::collection($ordered)->resolve($request);
    }

    private function meilisearchFilters(array $types, ?array $bounds, array $filters): array
    {
        $documentTypes = collect($types)
            ->map(fn (string $type) => config("discovery.types.{$type}"))
            ->filter()
            ->map(fn (string $type) => $this->quoteFilterValue($type))
            ->implode(', ');

        $clauses = ["type IN [{$documentTypes}]"];

        if ($bounds) {
            $clauses[] = sprintf(
                '_geoBoundingBox([%F, %F], [%F, %F])',
                $bounds['north'],
                $bounds['west'],
                $bounds['south'],
                $bounds['east']
            );
        }

        if ($filters['min_rating'] !== null) {
            $clauses[] = 'rating >= '.(float) $filters['min_rating'];
        }

        if ($filters['max_price'] !== null) {
            $clauses[] = '(type = "destination" OR price <= '.(float) $filters['max_price'].')';
        }

        if ($filters['region']) {
            $clauses[] = 'region = '.$this->quoteFilterValue($filters['region']);
        }

        if ($filters['category']) {
            $clauses[] = 'category = '.$this->quoteFilterValue($filters['category']);
        }

        if ($filters['min_stars'] !== null) {
            $clauses[] = '(type != "hotel" OR stars >= '.(float) $filters['min_stars'].')';
        }

        if ($filters['max_duration'] !== null) {
            $clauses[] = '(type != "tour" OR duration_days <= '.(int) $filters['max_duration'].')';
        }

        foreach ($filters['amenities'] as $amenity) {
            $clauses[] = 'amenities = '.$this->quoteFilterValue($amenity);
        }

        return $clauses;
    }

    private function meilisearchSort(?array $center, string $sort): array
    {
        if ($sort === 'price_asc') {
            return ['price:asc', 'rating:desc'];
        }

        if ($sort === 'price_desc') {
            return ['price:desc', 'rating:desc'];
        }

        if ($sort === 'rating') {
            return ['rating:desc'];
        }

        if ($sort === 'newest') {
            return ['created_at:desc', 'rating:desc'];
        }

        if (! $center) {
            return ['rating:desc'];
        }

        return [
            sprintf('_geoPoint(%F, %F):asc', $center['latitude'], $center['longitude']),
            'rating:desc',
        ];
    }

    private function meilisearchFacets(mixed $result): array
    {
        if (is_array($result)) {
            return $result['facetDistribution'] ?? [];
        }

        if (method_exists($result, 'getFacetDistribution')) {
            return $result->getFacetDistribution();
        }

        return [];
    }

    private function hits(mixed $result): array
    {
        if (is_array($result)) {
            return $result['hits'] ?? [];
        }

        if (method_exists($result, 'getHits')) {
            return $result->getHits();
        }

        return [];
    }

    private function payload(
        string $engine,
        string $query,
        ?array $bounds,
        ?array $center,
        int $perType,
        array $results,
        array $filters,
        string $sort,
        int $clusterPrecision,
        float $startedAt,
        array $indexedFacets = []
    ): array
    {
        $summary = collect($results)->map(fn ($items) => count($items))->all();
        $clusters = $this->clusters($results, $clusterPrecision);
        $facets = $indexedFacets ?: $this->facets($results);
        $resultCount = array_sum($summary);

        return [
            'query' => $query,
            'engine' => $engine,
            'bounds' => $bounds,
            'center' => $center,
            'per_type' => $perType,
            'sort' => $sort,
            'filters' => $filters,
            'results' => $results,
            'summary' => $summary,
            'facets' => $facets,
            'clusters' => $clusters,
            'viewport' => $this->viewport($bounds, $center, $resultCount, count($clusters)),
            'meta' => [
                'result_count' => $resultCount,
                'cluster_count' => count($clusters),
                'took_ms' => (int) round((microtime(true) - $startedAt) * 1000),
                'generated_at' => now()->toISOString(),
            ],
        ];
    }

    private function types(?string $raw): array
    {
        if (! $raw) {
            return self::DEFAULT_TYPES;
        }

        $types = collect(explode(',', $raw))
            ->map(fn ($type) => trim($type))
            ->filter(fn ($type) => in_array($type, self::DEFAULT_TYPES, true))
            ->unique()
            ->values()
            ->all();

        return $types ?: self::DEFAULT_TYPES;
    }

    private function bounds(array $validated): ?array
    {
        if (isset($validated['bbox'])) {
            [$west, $south, $east, $north] = array_map('floatval', explode(',', $validated['bbox']));
        } elseif (isset($validated['west'], $validated['south'], $validated['east'], $validated['north'])) {
            $west = (float) $validated['west'];
            $south = (float) $validated['south'];
            $east = (float) $validated['east'];
            $north = (float) $validated['north'];
        } else {
            return null;
        }

        if ($south > $north) {
            throw ValidationException::withMessages([
                'bbox' => ['The south coordinate must be less than or equal to north.'],
            ]);
        }

        return compact('west', 'south', 'east', 'north');
    }

    private function center(array $validated, ?array $bounds): ?array
    {
        if (isset($validated['center_lat'], $validated['center_lng'])) {
            return [
                'latitude' => (float) $validated['center_lat'],
                'longitude' => (float) $validated['center_lng'],
            ];
        }

        if (! $bounds) {
            return null;
        }

        return [
            'latitude' => ($bounds['south'] + $bounds['north']) / 2,
            'longitude' => ($bounds['west'] + $bounds['east']) / 2,
        ];
    }

    private function filters(array $validated): array
    {
        return [
            'min_rating' => Arr::get($validated, 'min_rating'),
            'max_price' => Arr::get($validated, 'max_price'),
            'region' => $this->stringFilter(Arr::get($validated, 'region')),
            'category' => $this->stringFilter(Arr::get($validated, 'category')),
            'amenities' => collect(explode(',', (string) Arr::get($validated, 'amenities', '')))
                ->map(fn ($amenity) => trim($amenity))
                ->filter()
                ->unique()
                ->take(8)
                ->values()
                ->all(),
            'min_stars' => Arr::get($validated, 'min_stars'),
            'max_duration' => Arr::get($validated, 'max_duration'),
        ];
    }

    private function stringFilter(mixed $value): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }

    private function withinBounds(Builder $builder, array $bounds): Builder
    {
        $builder->whereBetween('latitude', [$bounds['south'], $bounds['north']]);

        if ($bounds['west'] <= $bounds['east']) {
            return $builder->whereBetween('longitude', [$bounds['west'], $bounds['east']]);
        }

        return $builder->where(function (Builder $query) use ($bounds) {
            $query->whereBetween('longitude', [$bounds['west'], 180])
                ->orWhereBetween('longitude', [-180, $bounds['east']]);
        });
    }

    private function destinationText(Builder $builder, string $query): Builder
    {
        return $builder->where(function (Builder $subQuery) use ($query) {
            $subQuery->where('name', 'like', "%{$query}%")
                ->orWhere('description', 'like', "%{$query}%")
                ->orWhere('region', 'like', "%{$query}%")
                ->orWhere('category', 'like', "%{$query}%")
                ->orWhere('highlights', 'like', "%{$query}%");
        });
    }

    private function hotelText(Builder $builder, string $query): Builder
    {
        return $builder->where(function (Builder $subQuery) use ($query) {
            $subQuery->where('name', 'like', "%{$query}%")
                ->orWhere('description', 'like', "%{$query}%")
                ->orWhere('address', 'like', "%{$query}%")
                ->orWhereHas('destination', function (Builder $destinationQuery) use ($query) {
                    $destinationQuery->where('name', 'like', "%{$query}%")
                        ->orWhere('region', 'like', "%{$query}%");
                });
        });
    }

    private function tourText(Builder $builder, string $query): Builder
    {
        return $builder->where(function (Builder $subQuery) use ($query) {
            $subQuery->where('title', 'like', "%{$query}%")
                ->orWhere('description', 'like', "%{$query}%")
                ->orWhere('meeting_point', 'like', "%{$query}%")
                ->orWhereHas('destination', function (Builder $destinationQuery) use ($query) {
                    $destinationQuery->where('name', 'like', "%{$query}%")
                        ->orWhere('region', 'like', "%{$query}%");
                });
        });
    }

    private function sortResults($items, ?array $center, string $sort)
    {
        if ($sort === 'price_asc') {
            return $items->sortBy(fn ($item) => (float) ($item->price ?? PHP_FLOAT_MAX));
        }

        if ($sort === 'price_desc') {
            return $items->sortByDesc(fn ($item) => (float) ($item->price ?? 0));
        }

        if ($sort === 'rating') {
            return $items->sortByDesc(fn ($item) => (float) ($item->reviews_avg_rating ?? $item->rating ?? 0));
        }

        if ($sort === 'newest') {
            return $items->sortByDesc(fn ($item) => (string) ($item->created_at ?? ''));
        }

        if (! $center) {
            return $items->sortByDesc(fn ($item) => $this->recommendationScore($item, null));
        }

        if ($sort === 'distance') {
            return $items->sortBy(fn ($item) => $this->distanceToItem($item, $center));
        }

        return $items->sortByDesc(fn ($item) => $this->recommendationScore($item, $center));
    }

    private function filterByRating($items, mixed $minRating)
    {
        if ($minRating === null) {
            return $items;
        }

        return $items->filter(fn ($item) => (float) ($item->rating ?? 0) >= (float) $minRating);
    }

    private function databaseFetchLimit(int $perType): int
    {
        $multiplier = max(2, (int) config('discovery.database_fetch_multiplier', 6));
        $max = max(60, (int) config('discovery.database_fetch_max', 360));

        return min($max, max($perType, $perType * $multiplier));
    }

    private function whereJsonContainsAny(Builder $builder, string $column, array $values): Builder
    {
        return $builder->where(function (Builder $query) use ($column, $values) {
            foreach ($values as $value) {
                $query->orWhereJsonContains($column, $value);
            }
        });
    }

    private function recommendationScore($item, ?array $center): float
    {
        $rating = (float) ($item->reviews_avg_rating ?? $item->rating ?? 0);
        $reviews = log10(max(1, (int) ($item->reviews_count ?? 0)) + 1);
        $price = (float) ($item->price ?? 0);
        $pricePenalty = $price > 0 ? min(1.5, $price / 2000) : 0;
        $distancePenalty = $center ? min(2.5, $this->distanceToItem($item, $center) / 25) : 0;

        return ($rating * 2) + $reviews - $pricePenalty - $distancePenalty;
    }

    private function distanceToItem($item, array $center): float
    {
        return $this->distanceKm(
            (float) $center['latitude'],
            (float) $center['longitude'],
            (float) $item->latitude,
            (float) $item->longitude
        );
    }

    private function facets(array $results): array
    {
        $rows = collect($results)->flatten(1);

        return [
            'type' => collect($results)->map(fn ($items) => count($items))->filter()->all(),
            'region' => $this->countValues($rows->pluck('region')->filter()),
            'category' => $this->countValues($rows->pluck('category')->filter()),
            'amenities' => $this->countValues($rows->pluck('amenities')->flatten()->filter()),
            'rating' => [
                '4+' => $rows->filter(fn ($item) => (float) ($item['rating'] ?? 0) >= 4)->count(),
                '4.5+' => $rows->filter(fn ($item) => (float) ($item['rating'] ?? 0) >= 4.5)->count(),
            ],
        ];
    }

    private function countValues($values): array
    {
        return collect($values)
            ->map(fn ($value) => is_string($value) ? trim($value) : $value)
            ->filter()
            ->countBy()
            ->sortDesc()
            ->take(12)
            ->all();
    }

    private function clusters(array $results, int $precision): array
    {
        return collect($results)
            ->flatMap(function ($items, $type) {
                return collect($items)->map(fn ($item) => [
                    'type' => $type,
                    'id' => $item['id'] ?? null,
                    'label' => $item['name'] ?? $item['title'] ?? $type,
                    'latitude' => $item['latitude'] ?? null,
                    'longitude' => $item['longitude'] ?? null,
                ]);
            })
            ->filter(fn ($item) => is_numeric($item['latitude']) && is_numeric($item['longitude']))
            ->groupBy(fn ($item) => round((float) $item['latitude'], $precision).'|'.round((float) $item['longitude'], $precision))
            ->map(function (Collection $items) {
                $latitudes = $items->pluck('latitude')->map(fn ($value) => (float) $value);
                $longitudes = $items->pluck('longitude')->map(fn ($value) => (float) $value);

                return [
                    'id' => md5($items->pluck('id')->implode('|')),
                    'count' => $items->count(),
                    'latitude' => round($latitudes->avg(), 7),
                    'longitude' => round($longitudes->avg(), 7),
                    'types' => $items->pluck('type')->countBy()->all(),
                    'bounds' => [
                        'west' => $longitudes->min(),
                        'south' => $latitudes->min(),
                        'east' => $longitudes->max(),
                        'north' => $latitudes->max(),
                    ],
                    'sample' => $items->take(3)->values()->all(),
                ];
            })
            ->values()
            ->all();
    }

    private function viewport(?array $bounds, ?array $center, int $resultCount, int $clusterCount): array
    {
        if (! $bounds) {
            return [
                'area_km2' => null,
                'density_per_km2' => null,
                'cluster_count' => $clusterCount,
                'result_count' => $resultCount,
            ];
        }

        $width = $this->distanceKm(($bounds['south'] + $bounds['north']) / 2, $bounds['west'], ($bounds['south'] + $bounds['north']) / 2, $bounds['east']);
        $height = $this->distanceKm($bounds['south'], ($bounds['west'] + $bounds['east']) / 2, $bounds['north'], ($bounds['west'] + $bounds['east']) / 2);
        $area = max(0.01, $width * $height);

        return [
            'area_km2' => round($area, 2),
            'density_per_km2' => round($resultCount / $area, 3),
            'diagonal_km' => round($this->distanceKm($bounds['south'], $bounds['west'], $bounds['north'], $bounds['east']), 2),
            'center' => $center,
            'cluster_count' => $clusterCount,
            'result_count' => $resultCount,
        ];
    }

    private function distanceKm(float $latA, float $lngA, float $latB, float $lngB): float
    {
        $earthRadius = 6371;
        $latDelta = deg2rad($latB - $latA);
        $lngDelta = deg2rad($lngB - $lngA);
        $a = sin($latDelta / 2) ** 2
            + cos(deg2rad($latA)) * cos(deg2rad($latB)) * sin($lngDelta / 2) ** 2;

        return $earthRadius * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }

    private function quoteFilterValue(string $value): string
    {
        return '"'.str_replace('"', '\"', $value).'"';
    }
}
