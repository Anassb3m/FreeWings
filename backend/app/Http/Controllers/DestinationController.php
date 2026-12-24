<?php

namespace App\Http\Controllers;

use App\Http\Resources\DestinationResource;
use App\Http\Resources\ReviewResource;
use App\Models\Destination;
use App\Services\RecommendationService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class DestinationController extends Controller
{
    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'region' => ['sometimes', 'string', 'max:255'],
                'category' => ['sometimes', 'string', 'max:255'],
                'search' => ['sometimes', 'string', 'max:255'],
                'per_page' => ['sometimes', 'integer', 'between:1,60'],
            ]);
            $perPage = $validated['per_page'] ?? 12;

            $query = Destination::query()
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->with('tags');

            if ($request->filled('region')) {
                $query->where('region', $validated['region']);
            }

            if ($request->filled('category')) {
                $query->where('category', $validated['category']);
            }

            if ($request->filled('search')) {
                $search = $validated['search'];

                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhere('region', 'like', "%{$search}%")
                        ->orWhere('category', 'like', "%{$search}%");
                });
            }

            return DestinationResource::collection($query->latest()->paginate($perPage));
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve destinations');
        }
    }

    public function show($id)
    {
        try {
            $destination = Destination::with([
                'reviews.user',
                'hotels' => fn ($query) => $query
                    ->publiclyVisible()
                    ->withAvg('reviews', 'rating')
                    ->withCount('reviews'),
                'restaurants' => fn ($query) => $query
                    ->publiclyVisible()
                    ->withAvg('reviews', 'rating')
                    ->withCount('reviews'),
                'tours' => fn ($query) => $query
                    ->publiclyVisible()
                    ->with(['professional'])
                    ->withAvg('reviews', 'rating')
                    ->withCount('reviews'),
                'activities' => fn ($query) => $query
                    ->publiclyVisible()
                    ->withAvg('reviews', 'rating')
                    ->withCount('reviews'),
            ])->findOrFail($id);

            return new DestinationResource($destination);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Destination not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve destination');
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => $this->requiredLocalizedText(255),
                'description' => $this->requiredLocalizedText(),
                'region' => 'required|string|max:255',
                'latitude' => 'required|numeric|between:-90,90',
                'longitude' => 'required|numeric|between:-180,180',
                'category' => 'nullable|string|max:255',
                'climate' => 'nullable|string|max:255',
                'visa_requirements' => 'nullable|string',
                'highlights' => $this->nullableLocalizedText(),
                'image_url' => 'nullable|url',
            ]);

            $destination = Destination::create($validated);

            return response()->json($destination, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to create destination');
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $destination = Destination::findOrFail($id);

            $validated = $request->validate([
                'name' => $this->sometimesLocalizedText(255),
                'description' => $this->sometimesLocalizedText(),
                'region' => 'sometimes|string|max:255',
                'latitude' => 'sometimes|numeric|between:-90,90',
                'longitude' => 'sometimes|numeric|between:-180,180',
                'category' => 'nullable|string|max:255',
                'climate' => 'nullable|string|max:255',
                'visa_requirements' => 'nullable|string',
                'highlights' => $this->nullableLocalizedText(),
                'image_url' => 'nullable|url',
            ]);

            $destination->update($validated);

            return response()->json($destination);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Destination not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update destination');
        }
    }

    public function destroy($id)
    {
        try {
            $destination = Destination::findOrFail($id);
            $destination->delete();

            return response()->json(null, 204);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Destination not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to delete destination');
        }
    }

    public function reviews($id)
    {
        try {
            $destination = Destination::with(['reviews' => fn ($query) => $query->with('user')->latest()])
                ->findOrFail($id);

            return ReviewResource::collection($destination->reviews);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Destination not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve reviews');
        }
    }

    public function featured()
    {
        try {
            $validated = request()->validate([
                'limit' => ['sometimes', 'integer', 'between:1,12'],
            ]);
            $limit = $validated['limit'] ?? 6;

            $destinations = app(RecommendationService::class)->featuredDestinations($limit);

            return DestinationResource::collection($destinations);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve featured destinations');
        }
    }
}
