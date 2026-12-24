<?php

namespace App\Http\Controllers;

use App\Http\Resources\DestinationResource;
use App\Models\Destination;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class AdminDestinationController extends Controller
{
    public function index()
    {
        $sort = $this->safeSort(request('sort', 'created_at'), ['created_at', 'name', 'region']);

        $destinations = Destination::with(['featuredHotels', 'topActivities'])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->filter(request(['continent', 'climate', 'visa']))
            ->orderBy($sort, 'desc')
            ->paginate(15);

        return DestinationResource::collection($destinations);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => $this->requiredLocalizedText(255),
            'description' => $this->requiredLocalizedText(),
            'region' => 'required|string|max:255',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'climate' => 'nullable|string|max:255',
            'visa_requirements' => 'nullable|string',
            'category' => 'nullable|string|max:255',
            'highlights' => $this->nullableLocalizedText(),
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'featured_hotels' => 'sometimes|array',
            'featured_hotels.*' => 'exists:hotels,id',
            'top_activities' => 'sometimes|array',
            'top_activities.*' => 'exists:activities,id',
        ]);

        $destinationData = Arr::except($this->normalizeImageUrls($validated), ['featured_hotels', 'top_activities']);
        $destination = Destination::create($destinationData);

        if ($request->has('featured_hotels')) {
            $destination->featuredHotels()->sync($request->featured_hotels);
        }

        if ($request->has('top_activities')) {
            $destination->topActivities()->sync($request->top_activities);
        }

        return (new DestinationResource($destination->load(['featuredHotels', 'topActivities'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Destination $destination)
    {
        return new DestinationResource($destination->load(['featuredHotels', 'topActivities']));
    }

    public function update(Request $request, Destination $destination)
    {
        $validated = $request->validate([
            'name' => $this->sometimesLocalizedText(255),
            'description' => $this->sometimesLocalizedText(),
            'region' => 'sometimes|string|max:255',
            'latitude' => 'sometimes|numeric|between:-90,90',
            'longitude' => 'sometimes|numeric|between:-180,180',
            'climate' => 'nullable|string|max:255',
            'visa_requirements' => 'nullable|string',
            'category' => 'nullable|string|max:255',
            'highlights' => $this->nullableLocalizedText(),
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'featured_hotels' => 'sometimes|array',
            'featured_hotels.*' => 'exists:hotels,id',
            'top_activities' => 'sometimes|array',
            'top_activities.*' => 'exists:activities,id',
        ]);

        $destinationData = Arr::except($this->normalizeImageUrls($validated), ['featured_hotels', 'top_activities']);
        $destination->update($destinationData);

        if ($request->has('featured_hotels')) {
            $destination->featuredHotels()->sync($request->featured_hotels);
        }

        if ($request->has('top_activities')) {
            $destination->topActivities()->sync($request->top_activities);
        }

        return new DestinationResource($destination->fresh()->load(['featuredHotels', 'topActivities']));
    }

    public function destroy(Destination $destination)
    {
        $destination->delete();

        return response()->noContent();
    }
}
