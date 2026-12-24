<?php

// app/Http/Controllers/API/HotelController.php

namespace App\Http\Controllers;

use App\Http\Resources\HotelResource;
use App\Models\Hotel;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class HotelController extends Controller
{
    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'stars' => ['sometimes', 'integer', 'between:1,5'],
                'search' => ['sometimes', 'string', 'max:255'],
                'per_page' => ['sometimes', 'integer', 'between:1,60'],
            ]);
            $perPage = $validated['per_page'] ?? 10;

            $hotels = Hotel::query()
                ->publiclyVisible()
                ->with(['destination'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->when($request->filled('stars'), fn ($q) => $q->where('stars', '>=', $validated['stars']))
                ->when($request->filled('search'), function ($q) use ($validated) {
                    $search = $validated['search'];

                    $q->where(function ($subQuery) use ($search) {
                        $subQuery->where('name', 'like', "%{$search}%")
                            ->orWhere('description', 'like', "%{$search}%")
                            ->orWhere('address', 'like', "%{$search}%")
                            ->orWhereHas('destination', function ($destinationQuery) use ($search) {
                                $destinationQuery->where('name', 'like', "%{$search}%")
                                    ->orWhere('region', 'like', "%{$search}%");
                            });
                    });
                })
                ->latest()
                ->paginate($perPage);

            return HotelResource::collection($hotels);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve hotels');
        }
    }

    public function show($id)
    {
        try {
            $hotel = Hotel::query()
                ->publiclyVisible()
                ->with(['destination', 'reviews.user', 'rooms'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->findOrFail($id);

            return new HotelResource($hotel);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Hotel not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve hotel');
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => $this->requiredLocalizedText(255),
                'description' => $this->requiredLocalizedText(),
                'destination_id' => 'required|exists:destinations,id',
                'stars' => 'required|integer|between:1,5',
                'price' => 'nullable|numeric|min:0',
                'address' => 'required|string',
                'latitude' => 'nullable|numeric|between:-90,90',
                'longitude' => 'nullable|numeric|between:-180,180',
                'amenities' => 'nullable|array',
                'image_urls' => 'nullable|array',
                'image_urls.*' => 'url',
            ]);

            $hotel = Hotel::create($validated);

            return response()->json($hotel, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to create hotel');
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $hotel = Hotel::findOrFail($id);

            $validated = $request->validate([
                'name' => $this->sometimesLocalizedText(255),
                'description' => $this->sometimesLocalizedText(),
                'destination_id' => 'sometimes|exists:destinations,id',
                'stars' => 'sometimes|integer|between:1,5',
                'price' => 'nullable|numeric|min:0',
                'address' => 'sometimes|string',
                'latitude' => 'nullable|numeric|between:-90,90',
                'longitude' => 'nullable|numeric|between:-180,180',
                'amenities' => 'nullable|array',
                'image_urls' => 'nullable|array',
                'image_urls.*' => 'url',
            ]);

            $hotel->update($validated);

            return response()->json($hotel);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Hotel not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update hotel');
        }
    }

    public function destroy($id)
    {
        try {
            $hotel = Hotel::findOrFail($id);
            $hotel->delete();

            return response()->json(null, 204);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Hotel not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to delete hotel');
        }
    }
}
