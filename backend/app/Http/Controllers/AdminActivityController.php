<?php

namespace App\Http\Controllers;

use App\Http\Resources\ActivityResource;
use App\Models\Activity;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class AdminActivityController extends Controller
{
    public function index()
    {
        $sort = $this->safeSort(request('sort', 'created_at'), ['created_at', 'title', 'price', 'capacity', 'duration_minutes']);

        $activities = Activity::with(['destination', 'guides', 'schedules'])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->filter(request(['type', 'difficulty', 'status']))
            ->orderBy($sort, 'desc')
            ->paginate(15);

        return ActivityResource::collection($activities);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'destination_id' => 'required|exists:destinations,id',
            'category' => 'nullable|string|max:255',
            'difficulty_level' => 'nullable|string|max:255',
            'price' => 'nullable|numeric|min:0',
            'base_price' => 'nullable|numeric|min:0',
            'capacity' => 'nullable|integer|min:1',
            'duration_minutes' => 'nullable|integer|min:1',
            'equipment_requirements' => 'nullable|string',
            'status' => 'sometimes|in:active,pending,rejected,inactive',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'guides' => 'sometimes|array',
            'guides.*' => 'exists:users,id',
            'schedules' => 'sometimes|array',
            'schedules.*.start_time' => 'required_with:schedules|date_format:H:i',
            'schedules.*.end_time' => 'required_with:schedules|date_format:H:i',
            'schedules.*.max_participants' => 'nullable|integer|min:1',
        ]);

        $activityData = Arr::except($this->normalizeImageUrls($validated), ['guides', 'schedules']);
        $activity = Activity::create($activityData);

        if ($request->has('guides')) {
            $activity->guides()->sync($request->guides);
        }

        if ($request->has('schedules')) {
            foreach ($request->schedules as $schedule) {
                $activity->schedules()->create([
                    'start_time' => $schedule['start_time'],
                    'end_time' => $schedule['end_time'],
                    'max_participants' => $schedule['max_participants'] ?? 10,
                ]);
            }
        }

        return (new ActivityResource($activity->load(['destination', 'guides', 'schedules'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Activity $activity)
    {
        return new ActivityResource($activity->load(['destination', 'guides', 'schedules']));
    }

    public function update(Request $request, Activity $activity)
    {
        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'destination_id' => 'sometimes|exists:destinations,id',
            'category' => 'nullable|string|max:255',
            'difficulty_level' => 'nullable|string|max:255',
            'price' => 'nullable|numeric|min:0',
            'base_price' => 'nullable|numeric|min:0',
            'capacity' => 'nullable|integer|min:1',
            'duration_minutes' => 'nullable|integer|min:1',
            'equipment_requirements' => 'nullable|string',
            'status' => 'sometimes|in:active,pending,rejected,inactive',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'guides' => 'sometimes|array',
            'guides.*' => 'exists:users,id',
            'schedules' => 'sometimes|array',
            'schedules.*.start_time' => 'required_with:schedules|date_format:H:i',
            'schedules.*.end_time' => 'required_with:schedules|date_format:H:i',
            'schedules.*.max_participants' => 'nullable|integer|min:1',
        ]);

        $activityData = Arr::except($this->normalizeImageUrls($validated), ['guides', 'schedules']);
        $activity->update($activityData);

        if ($request->has('guides')) {
            $activity->guides()->sync($request->guides);
        }

        if ($request->has('schedules')) {
            $activity->schedules()->delete();
            foreach ($request->schedules as $schedule) {
                $activity->schedules()->create([
                    'start_time' => $schedule['start_time'],
                    'end_time' => $schedule['end_time'],
                    'max_participants' => $schedule['max_participants'] ?? 10,
                ]);
            }
        }

        return new ActivityResource($activity->fresh()->load(['destination', 'guides', 'schedules']));
    }

    public function destroy(Activity $activity)
    {
        $activity->delete();

        return response()->noContent();
    }
}
