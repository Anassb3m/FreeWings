<?php

// app/Http/Controllers/API/ActivityController.php

namespace App\Http\Controllers;

use App\Http\Resources\ActivityResource;
use App\Models\Activity;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class ActivityController extends Controller
{
    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'q' => ['sometimes', 'string', 'min:2', 'max:120'],
                'type' => ['sometimes', 'string', 'max:255'],
                'difficulty' => ['sometimes', 'string', 'max:255'],
                'per_page' => ['sometimes', 'integer', 'between:1,60'],
            ]);
            $perPage = $validated['per_page'] ?? 10;

            $activities = Activity::query()
                ->publiclyVisible()
                ->with('destination')
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->when($request->filled('type'), fn ($q) => $q->where('category', $validated['type']))
                ->when($request->filled('difficulty'), fn ($q) => $q->where('difficulty_level', $validated['difficulty']))
                ->when($request->filled('q'), function ($builder) use ($validated) {
                    $search = trim($validated['q']);

                    $builder->where(function ($q) use ($search) {
                        $q->where('title', 'LIKE', "%{$search}%")
                            ->orWhere('description', 'LIKE', "%{$search}%")
                            ->orWhere('category', 'LIKE', "%{$search}%")
                            ->orWhereHas('destination', fn ($destination) => $destination->where('name', 'LIKE', "%{$search}%"));
                    });
                })
                ->paginate($perPage);

            return ActivityResource::collection($activities);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve activities');
        }
    }

    public function show($id)
    {
        try {
            $activity = Activity::query()
                ->publiclyVisible()
                ->with([
                    'destination',
                    'reviews.user',
                    'tags',
                ])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->findOrFail($id);

            return new ActivityResource($activity);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Activity not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve activity');
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'title' => 'required|string|max:255',
                'description' => 'required|string',
                'destination_id' => 'required|exists:destinations,id',
                'category' => 'nullable|string|max:255',
                'difficulty_level' => 'nullable|string|max:255',
                'price' => 'nullable|numeric|min:0',
                'base_price' => 'nullable|numeric|min:0',
                'duration_minutes' => 'nullable|integer|min:1',
                'capacity' => 'nullable|integer|min:1',
                'equipment_requirements' => 'nullable|string',
                'status' => 'sometimes|in:active,inactive',
                'image_url' => 'nullable|url',
            ]);

            $activity = Activity::create($validated);

            return response()->json($activity, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to create activity');
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $activity = Activity::findOrFail($id);

            $validated = $request->validate([
                'title' => 'sometimes|string|max:255',
                'description' => 'sometimes|string',
                'destination_id' => 'sometimes|exists:destinations,id',
                'category' => 'nullable|string|max:255',
                'difficulty_level' => 'nullable|string|max:255',
                'price' => 'nullable|numeric|min:0',
                'base_price' => 'nullable|numeric|min:0',
                'duration_minutes' => 'nullable|integer|min:1',
                'capacity' => 'nullable|integer|min:1',
                'equipment_requirements' => 'nullable|string',
                'status' => 'sometimes|in:active,inactive',
                'image_url' => 'nullable|url',
            ]);

            $activity->update($validated);

            return response()->json($activity);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Activity not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update activity');
        }
    }

    public function destroy($id)
    {
        try {
            $activity = Activity::findOrFail($id);
            $activity->delete();

            return response()->json(null, 204);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Activity not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to delete activity');
        }
    }
}
