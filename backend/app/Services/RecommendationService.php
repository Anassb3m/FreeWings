<?php

namespace App\Services;

use App\Models\Destination;
use App\Models\Tour;
use Illuminate\Support\Facades\Log;

class RecommendationService
{
    public function featuredDestinations(int $limit = 6)
    {
        try {
            return Destination::query()
                ->withAvg('reviews', 'rating')
                ->withCount([
                    'reviews',
                    'hotels as active_hotels_count' => fn ($query) => $query->publiclyVisible(),
                    'restaurants as active_restaurants_count' => fn ($query) => $query->publiclyVisible(),
                    'tours as active_tours_count' => fn ($query) => $query->publiclyVisible(),
                    'activities as active_activities_count' => fn ($query) => $query->publiclyVisible(),
                ])
                ->orderByRaw($this->destinationScoreSql().' DESC')
                ->latest()
                ->limit($limit)
                ->get();
        } catch (\Exception $e) {
            Log::error('FeaturedDestinationRecommendation Error: '.$e->getMessage());

            return collect();
        }
    }

    public function featuredTours(int $limit = 6)
    {
        try {
            return Tour::query()
                ->publiclyVisible()
                ->with(['destination', 'professional'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->orderByDesc('is_featured')
                ->orderByRaw('(COALESCE(reviews_avg_rating, 0) * 20) + (reviews_count * 4) DESC')
                ->latest()
                ->limit($limit)
                ->get();
        } catch (\Exception $e) {
            Log::error('FeaturedTourRecommendation Error: '.$e->getMessage());

            return collect();
        }
    }

    private function destinationScoreSql(): string
    {
        return implode(' + ', [
            '(COALESCE(reviews_avg_rating, 0) * 20)',
            '(reviews_count * 4)',
            '(active_hotels_count * 3)',
            '(active_restaurants_count * 2)',
            '(active_tours_count * 4)',
            '(active_activities_count * 3)',
            '(CASE WHEN long_description IS NOT NULL AND LENGTH(long_description) >= 240 THEN 12 ELSE 0 END)',
            '(CASE WHEN highlights IS NOT NULL AND LENGTH(highlights) >= 40 THEN 8 ELSE 0 END)',
            $this->seasonalMoroccoBoostSql(),
        ]);
    }

    private function seasonalMoroccoBoostSql(): string
    {
        $month = (int) now()->month;

        $seasonalCategories = match (true) {
            in_array($month, [6, 7, 8], true) => ['Coastal', 'Urban Coastal', 'Port City', 'Lagoon Adventure', 'Atlas Mountain'],
            in_array($month, [12, 1, 2], true) => ['Desert', 'Kasbah Cinema', 'Heritage', 'Cultural'],
            in_array($month, [3, 4, 5, 9, 10, 11], true) => ['Cultural', 'Heritage', 'Capital Heritage', 'Atlas Mountain', 'Desert'],
            default => ['Cultural'],
        };

        $quoted = collect($seasonalCategories)
            ->map(fn (string $category) => "'".strtolower(str_replace("'", "''", $category))."'")
            ->implode(',');

        return "(CASE WHEN LOWER(category) IN ({$quoted}) THEN 18 ELSE 0 END)";
    }
}
