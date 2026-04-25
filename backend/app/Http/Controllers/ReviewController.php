<?php

// app/Http/Controllers/API/ReviewController.php
namespace App\Http\Controllers;

use App\Models\Review;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class ReviewController extends Controller
{
    public function index(Request $request)
    {
        $reviews = Review::query()
            ->with(['user', 'reviewable'])
            ->when($request->has('type'), function($q) use ($request) {
                $q->where('reviewable_type', 'App\Models\\' . ucfirst($request->type));
            })
            ->when($request->has('rating'), function($q) {
                $q->where('rating', '>=', request('rating'));
            })
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return response()->json($reviews);
    }

    public function show($id)
    {
        return response()->json(
            Review::with(['user.profile', 'reviewable'])->findOrFail($id)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'content' => 'required|string',
            'rating' => 'required|integer|between:1,5',
            'user_id' => 'required|exists:users,id',
            'reviewable_type' => 'required|in:Destination,Hotel,Activity,Tour',
            'reviewable_id' => 'required|exists:'. strtolower($request->reviewable_type) .'s,id'
        ]);

        return response()->json(Review::create($validated), 201);
    }

    public function update(Request $request, $id)
    {
        $review = Review::findOrFail($id);
        $review->update($request->all());
        return response()->json($review);
    }

    public function destroy($id)
    {
        Review::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
