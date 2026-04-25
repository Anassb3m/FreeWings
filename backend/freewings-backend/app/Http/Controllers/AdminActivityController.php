<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use Illuminate\Http\Request;

class AdminActivityController extends Controller
{
    public function index()
    {
        return Activity::with(['destination'])
            ->filter(request(['type', 'difficulty', 'status']))
            ->orderBy(request('sort', 'created_at'), 'desc')
            ->paginate(15)
            ->through(function ($activity) {
                return $activity->append([
                    'booking_stats',
                    'capacity_utilization',
                    'safety_rating'
                ]);
            });
    }

    public function store(Request $request)
    {
        $activity = Activity::create([
            'name' => $request->name,
            'description' => $request->description,
            'destination_id' => $request->destination_id,
            'base_price' => $request->base_price,
            'capacity' => $request->capacity,
            'equipment_requirements' => $request->equipment_requirements
        ]);

        $this->syncActivityData($activity, $request);
        return response()->json($activity->load('media'), 201);
    }

    public function update(Request $request, Activity $activity)
    {
        $activity->update($request->only([
            'name', 'description', 'destination_id', 'base_price',
            'capacity', 'equipment_requirements'
        ]));

        $this->syncActivityData($activity, $request);
        return response()->json($activity->fresh()->load(['schedules', 'guides']));
    }

    public function destroy(Activity $activity)
    {
        $activity->deactivateWithDependencies();
        return response()->noContent();
    }

    private function syncActivityData($activity, $request)
    {
        if ($request->has('guides')) {
            $activity->guides()->sync($request->guides);
        }

        if ($request->has('schedules')) {
            $activity->schedules()->upsert(
                $request->schedules,
                ['id'],
                ['start_time', 'end_time', 'max_participants']
            );
        }

        if ($request->hasFile('activity_images')) {
            $activity->addMultipleMediaFromRequest(['activity_images'])
                ->each(fn($file) => $file->toMediaCollection('activity_gallery'));
        }
    }
}
