<?php

namespace App\Http\Controllers;

use App\Http\Resources\RestaurantResource;
use App\Models\Restaurant;
use Illuminate\Http\Request;

class AdminRestaurantController extends Controller
{
    public function index()
    {
        $sort = $this->safeSort(request('sort', 'created_at'), ['created_at', 'name', 'rating', 'price_range']);

        $restaurants = Restaurant::with('destination')
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->when(request('type'), fn ($query, $type) => $query->where('cuisine_type', $type))
            ->when(request('price_range'), fn ($query, $priceRange) => $query->where('price_range', $priceRange))
            ->when(request('rating'), fn ($query, $rating) => $query->where('rating', '>=', $rating))
            ->when(request('status'), fn ($query, $status) => $query->where('status', $status))
            ->orderBy($sort, 'desc')
            ->paginate(15);

        return RestaurantResource::collection($restaurants);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'destination_id' => 'required|exists:destinations,id',
            'description' => 'required|string',
            'location' => 'required|string|max:255',
            'price_range' => 'required|string|max:50',
            'cuisine_type' => 'required|string|max:255',
            'opening_hours' => 'required|string|max:255',
            'rating' => 'nullable|numeric|min:0|max:5',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'status' => 'sometimes|in:active,pending,rejected,inactive',
        ]);

        $restaurant = Restaurant::create($this->normalizeImageUrls($validated));

        return (new RestaurantResource($restaurant->load('destination')))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Restaurant $restaurant)
    {
        return new RestaurantResource($restaurant->load('destination'));
    }

    public function update(Request $request, Restaurant $restaurant)
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'destination_id' => 'sometimes|exists:destinations,id',
            'description' => 'sometimes|string',
            'location' => 'sometimes|string|max:255',
            'price_range' => 'sometimes|string|max:50',
            'cuisine_type' => 'sometimes|string|max:255',
            'opening_hours' => 'sometimes|string|max:255',
            'rating' => 'nullable|numeric|min:0|max:5',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'status' => 'sometimes|in:active,pending,rejected,inactive',
        ]);

        $restaurant->update($this->normalizeImageUrls($validated));

        return new RestaurantResource($restaurant->fresh()->load('destination'));
    }

    public function destroy(Restaurant $restaurant)
    {
        $restaurant->delete();

        return response()->noContent();
    }
}
