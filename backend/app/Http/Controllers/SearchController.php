<?php

// app/Http/Controllers/API/SearchController.php

namespace App\Http\Controllers;

use App\Http\Resources\ActivityResource;
use App\Http\Resources\DestinationResource;
use App\Http\Resources\HotelResource;
use App\Http\Resources\RestaurantResource;
use App\Http\Resources\TourResource;
use App\Models\Activity;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Restaurant;
use App\Models\Tour;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class SearchController extends Controller
{
    public function unifiedSearch(Request $request)
    {
        try {
            $validated = $request->validate([
                'q' => ['required', 'string', 'min:2', 'max:120'],
                'type' => ['sometimes', 'string', 'in:destinations,hotels,restaurants,tours,activities'],
                'limit' => ['sometimes', 'integer', 'between:1,10'],
            ]);

            $query = trim($validated['q']);
            if (mb_strlen($query) < 2) {
                throw ValidationException::withMessages([
                    'q' => ['The q field must be at least 2 characters.'],
                ]);
            }

            $type = $validated['type'] ?? null;
            $limit = (int) ($validated['limit'] ?? 8);
            $results = [];

            $searchables = [
                'destinations' => Destination::class,
                'hotels' => Hotel::class,
                'restaurants' => Restaurant::class,
                'tours' => Tour::class,
                'activities' => Activity::class,
            ];

            foreach ($searchables as $key => $model) {
                if (! $type || $type === $key) {
                    $nameField = ($key === 'tours' || $key === 'activities') ? 'title' : 'name';

                    $data = $model::query()
                        ->when(
                            method_exists($model, 'scopePubliclyVisible'),
                            fn ($q) => $q->publiclyVisible()
                        )
                        ->withAvg('reviews', 'rating')
                        ->withCount('reviews')
                        ->where(function ($q) use ($query, $key, $nameField) {
                            $q->where($nameField, 'LIKE', "%{$query}%")
                                ->orWhere('description', 'LIKE', "%{$query}%");

                            if ($key === 'destinations') {
                                $q->orWhere('highlights', 'LIKE', "%{$query}%")
                                    ->orWhere('region', 'LIKE', "%{$query}%");
                            }

                            if ($key === 'activities') {
                                $q->orWhere('category', 'LIKE', "%{$query}%");
                            }

                            if ($key === 'restaurants') {
                                $q->orWhere('cuisine_type', 'LIKE', "%{$query}%")
                                    ->orWhere('location', 'LIKE', "%{$query}%");
                            }
                        })
                        ->orderByDesc('reviews_avg_rating')
                        ->latest()
                        ->limit($limit)
                        ->get();

                    $results[$key] = match ($key) {
                        'destinations' => DestinationResource::collection($data)->resolve($request),
                        'hotels' => HotelResource::collection($data)->resolve($request),
                        'restaurants' => RestaurantResource::collection($data)->resolve($request),
                        'tours' => TourResource::collection($data)->resolve($request),
                        'activities' => ActivityResource::collection($data)->resolve($request),
                    };
                }
            }

            return response()->json([
                'query' => $query,
                'limit' => $limit,
                'results' => $results,
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Search failed');
        }
    }
}
