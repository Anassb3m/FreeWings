<?php

// app/Http/Controllers/API/RestaurantController.php

namespace App\Http\Controllers;

use App\Http\Resources\RestaurantResource;
use App\Models\Restaurant;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class RestaurantController extends Controller
{
    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'cuisine' => ['sometimes', 'string', 'max:255'],
                'rating' => ['sometimes', 'numeric', 'between:0,5'],
                'search' => ['sometimes', 'string', 'max:255'],
                'per_page' => ['sometimes', 'integer', 'between:1,60'],
            ]);
            $perPage = $validated['per_page'] ?? 12;

            $restaurants = Restaurant::query()
                ->publiclyVisible()
                ->with('destination')
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->when($request->filled('cuisine'), fn ($q) => $q->where('cuisine_type', $validated['cuisine']))
                ->when($request->filled('rating'), fn ($q) => $q->where('rating', '>=', $validated['rating']))
                ->when($request->filled('search'), function ($q) use ($validated) {
                    $search = $validated['search'];

                    $q->where(function ($subQuery) use ($search) {
                        $subQuery->where('name', 'like', "%{$search}%")
                            ->orWhere('description', 'like', "%{$search}%")
                            ->orWhere('cuisine_type', 'like', "%{$search}%")
                            ->orWhere('location', 'like', "%{$search}%")
                            ->orWhereHas('destination', function ($destinationQuery) use ($search) {
                                $destinationQuery->where('name', 'like', "%{$search}%")
                                    ->orWhere('region', 'like', "%{$search}%");
                            });
                    });
                })
                ->latest()
                ->paginate($perPage);

            return RestaurantResource::collection($restaurants);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve restaurants');
        }
    }

    public function show($id)
    {
        try {
            $restaurant = Restaurant::query()
                ->publiclyVisible()
                ->with(['reviews.user'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->findOrFail($id);

            return new RestaurantResource($restaurant);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Restaurant not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve restaurant');
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'description' => 'required|string',
                'destination_id' => 'required|exists:destinations,id',
                'cuisine_type' => 'required|string|max:255',
                'price_range' => 'required|string|max:50',
                'location' => 'required|string',
                'opening_hours' => 'required|date_format:H:i',
                'image_url' => 'nullable|url',
            ]);

            $restaurant = Restaurant::create($validated);

            return response()->json($restaurant, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to create restaurant');
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $restaurant = Restaurant::findOrFail($id);

            $validated = $request->validate([
                'name' => 'sometimes|string|max:255',
                'description' => 'sometimes|string',
                'destination_id' => 'sometimes|exists:destinations,id',
                'cuisine_type' => 'sometimes|string|max:255',
                'price_range' => 'sometimes|string|max:50',
                'location' => 'sometimes|string',
                'opening_hours' => 'sometimes|date_format:H:i',
                'image_url' => 'nullable|url',
            ]);

            $restaurant->update($validated);

            return response()->json($restaurant);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Restaurant not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update restaurant');
        }
    }

    public function destroy($id)
    {
        try {
            $restaurant = Restaurant::findOrFail($id);
            $restaurant->delete();

            return response()->json(null, 204);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Restaurant not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to delete restaurant');
        }
    }
}
