<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use Illuminate\Http\Request;

class AdminDestinationController extends Controller
{
    public function index()
    {
        return Destination::with(['region', 'featuredHotels', 'topActivities'])
            ->filter(request(['continent', 'climate', 'visa']))
            ->orderBy(request('sort', 'popularity_score'), 'desc')
            ->paginate(15)
            ->through(function ($destination) {
                return $destination->append(['visitor_stats', 'safety_index']);
            });
    }

    public function store(Request $request)
    {
        $destination = Destination::create([
            'name' => $request->name,
            'description' => $request->description,
            'region_id' => $request->region_id,
            'climate' => $request->climate,
            'visa_requirements' => $request->visa_requirements,
            'seo_meta' => $request->seo_meta
        ]);

        $this->handleMedia($destination, $request);
        return response()->json($destination->load('media'), 201);
    }

    public function update(Request $request, Destination $destination)
    {
        $destination->update($request->only([
            'name', 'description', 'region_id', 'climate', 'visa_requirements', 'seo_meta'
        ]));
        
        $this->handleFeaturedRelations($destination, $request);
        return response()->json($destination->fresh()->load(['featuredHotels', 'topActivities']));
    }

    public function destroy(Destination $destination)
    {
        $destination->safeDeleteWithDependencies();
        return response()->noContent();
    }

    private function handleMedia($destination, $request)
    {
        if ($request->hasFile('hero_images')) {
            $destination->addMultipleMediaFromRequest(['hero_images'])
                ->each(fn($file) => $file->toMediaCollection('destination_hero'));
        }
    }

    private function handleFeaturedRelations($destination, $request)
    {
        if ($request->has('featured_hotels')) {
            $destination->featuredHotels()->sync($request->featured_hotels);
        }
        
        if ($request->has('top_activities')) {
            $destination->topActivities()->sync($request->top_activities);
        }
    }
}
