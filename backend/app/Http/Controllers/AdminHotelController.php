<?php

namespace App\Http\Controllers;

use App\Http\Resources\HotelResource;
use App\Models\Hotel;
use Illuminate\Http\Request;

class AdminHotelController extends Controller
{
    public function index()
    {
        $sort = $this->safeSort(request('sort', 'created_at'), ['created_at', 'name', 'price', 'stars']);

        $hotels = Hotel::with(['rooms', 'destination'])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->when(request('stars'), fn ($query, $stars) => $query->where('stars', '>=', $stars))
            ->when(request('destination_id'), fn ($query, $destinationId) => $query->where('destination_id', $destinationId))
            ->when(request('status'), fn ($query, $status) => $query->where('status', $status))
            ->orderBy($sort, 'desc')
            ->paginate(15);

        return HotelResource::collection($hotels);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => $this->requiredLocalizedText(255),
            'destination_id' => 'required|exists:destinations,id',
            'description' => $this->requiredLocalizedText(),
            'long_description' => $this->nullableLocalizedText(),
            'price' => 'nullable|numeric|min:0',
            'address' => 'required|string|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'stars' => 'nullable|numeric|min:0|max:5',
            'amenities' => 'nullable|array',
            'amenities.*' => 'string|max:100',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'status' => 'sometimes|in:active,pending,rejected,inactive',
        ]);

        $hotel = Hotel::create($this->normalizeImageUrls($validated));

        return (new HotelResource($hotel->load(['rooms', 'destination'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Hotel $hotel)
    {
        return new HotelResource($hotel->load(['rooms', 'destination']));
    }

    public function update(Request $request, Hotel $hotel)
    {
        $validated = $request->validate([
            'name' => $this->sometimesLocalizedText(255),
            'destination_id' => 'sometimes|exists:destinations,id',
            'description' => $this->sometimesLocalizedText(),
            'long_description' => $this->nullableLocalizedText(),
            'price' => 'nullable|numeric|min:0',
            'address' => 'sometimes|string|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'stars' => 'nullable|numeric|min:0|max:5',
            'amenities' => 'nullable|array',
            'amenities.*' => 'string|max:100',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'status' => 'sometimes|in:active,pending,rejected,inactive',
        ]);

        $hotel->update($this->normalizeImageUrls($validated));

        return new HotelResource($hotel->fresh()->load(['rooms', 'destination']));
    }

    public function destroy(Hotel $hotel)
    {
        $hotel->delete();

        return response()->noContent();
    }
}
