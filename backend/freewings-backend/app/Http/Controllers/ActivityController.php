<?php

// app/Http/Controllers/API/ActivityController.php
namespace App\Http\Controllers;

use App\Models\Activity;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class ActivityController extends Controller
{
    public function index(Request $request)
    {
        $activities = Activity::query()
            ->with(['destination', 'reviews'])
            ->when($request->type, fn($q) => $q->where('activity_type', $request->type))
            ->when($request->difficulty, fn($q) => $q->where('difficulty_level', $request->difficulty))
            ->paginate(10);

        return response()->json($activities);
    }

    public function show($id)
    {
        return response()->json(
            Activity::with([
                'reviews.user'
            ])->findOrFail($id)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'destination_id' => 'required|exists:destinations,id',
            'activity_type' => 'required|in:hiking,cultural,water-sports',
            'duration' => 'required|integer',
            'base_price' => 'required|numeric'
        ]);

        return response()->json(Activity::create($validated), 201);
    }

    public function update(Request $request, $id)
    {
        $activity = Activity::findOrFail($id);
        $activity->update($request->all());
        return response()->json($activity);
    }

    public function destroy($id)
    {
        Activity::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
