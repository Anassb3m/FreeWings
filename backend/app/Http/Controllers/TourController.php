<?php

// app/Http/Controllers/API/TourController.php

namespace App\Http\Controllers;

use App\Http\Resources\ReviewResource;
use App\Http\Resources\TourResource;
use App\Models\Tour;
use Illuminate\Http\Request;

class TourController extends Controller
{
    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'duration' => ['sometimes', 'integer', 'min:1'],
                'price_range' => ['sometimes', 'regex:/^\d+(\.\d+)?,\d+(\.\d+)?$/'],
                'destination_id' => ['sometimes', 'exists:destinations,id'],
                'search' => ['sometimes', 'string', 'max:255'],
                'per_page' => ['sometimes', 'integer', 'between:1,60'],
            ]);
            $perPage = $validated['per_page'] ?? 12;

            $tours = Tour::query()
                ->publiclyVisible()
                ->with(['destination', 'professional'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->when($request->filled('duration'), fn ($q) => $q->where('duration', $validated['duration']))
                ->when($request->filled('price_range'), fn ($q) => $q->whereBetween('price', explode(',', $validated['price_range'])))
                ->when($request->filled('destination_id'), fn ($q) => $q->where('destination_id', $validated['destination_id']))
                ->when($request->filled('search'), function ($q) use ($validated) {
                    $search = $validated['search'];

                    $q->where(function ($subQuery) use ($search) {
                        $subQuery->where('title', 'like', "%{$search}%")
                            ->orWhere('description', 'like', "%{$search}%")
                            ->orWhere('meeting_point', 'like', "%{$search}%")
                            ->orWhereHas('destination', function ($destinationQuery) use ($search) {
                                $destinationQuery->where('name', 'like', "%{$search}%")
                                    ->orWhere('region', 'like', "%{$search}%");
                            });
                    });
                })
                ->latest()
                ->paginate($perPage);

            return TourResource::collection($tours);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve tours');
        }
    }

    public function show($id)
    {
        try {
            $tour = Tour::query()
                ->publiclyVisible()
                ->with(['reviews.user', 'destination', 'professional'])
                ->findOrFail($id);

            return new TourResource($tour);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Tour not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve tour');
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'title' => $this->requiredLocalizedText(255),
                'description' => $this->requiredLocalizedText(),
                'destination_id' => 'required|exists:destinations,id',
                'professional_id' => 'nullable|exists:professionals,id',
                'price' => 'required|numeric|min:0',
                'duration' => 'required|integer|min:1',
                'capacity' => 'required|integer|min:1',
                'meeting_point' => $this->requiredLocalizedText(255),
                'latitude' => 'nullable|numeric|between:-90,90',
                'longitude' => 'nullable|numeric|between:-180,180',
                'image_urls' => 'nullable|array',
                'image_urls.*' => 'url',
            ]);

            return response()->json(Tour::create($validated), 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to create tour');
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $tour = Tour::findOrFail($id);

            $validated = $request->validate([
                'title' => $this->sometimesLocalizedText(255),
                'description' => $this->sometimesLocalizedText(),
                'destination_id' => 'sometimes|exists:destinations,id',
                'professional_id' => 'nullable|exists:professionals,id',
                'price' => 'sometimes|numeric|min:0',
                'duration' => 'sometimes|integer|min:1',
                'capacity' => 'sometimes|integer|min:1',
                'meeting_point' => $this->sometimesLocalizedText(255),
                'latitude' => 'nullable|numeric|between:-90,90',
                'longitude' => 'nullable|numeric|between:-180,180',
                'image_urls' => 'nullable|array',
                'image_urls.*' => 'url',
            ]);

            $tour->update($validated);

            return response()->json($tour);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Tour not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update tour');
        }
    }

    public function destroy($id)
    {
        try {
            $tour = Tour::findOrFail($id);
            $tour->delete();

            return response()->json(null, 204);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Tour not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to delete tour');
        }
    }

    public function featured()
    {
        try {
            $validated = request()->validate([
                'limit' => ['sometimes', 'integer', 'between:1,12'],
            ]);
            $limit = $validated['limit'] ?? 3;

            $query = Tour::query()
                ->publiclyVisible()
                ->with(['destination', 'professional'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews');

            $featured = (clone $query)
                ->where('is_featured', true)
                ->orderByDesc('reviews_avg_rating')
                ->latest()
                ->limit($limit)
                ->get();

            if ($featured->isEmpty()) {
                $featured = $query
                    ->orderByDesc('reviews_avg_rating')
                    ->latest()
                    ->limit($limit)
                    ->get();
            }

            return TourResource::collection($featured);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve featured tours');
        }
    }

    public function reviews($id)
    {
        try {
            $tour = Tour::query()
                ->publiclyVisible()
                ->with(['reviews' => fn ($query) => $query->with('user')->latest()])
                ->findOrFail($id);

            return ReviewResource::collection($tour->reviews);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Tour not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve reviews');
        }
    }
}
