<?php 
// app/Http/Controllers/API/HotelController.php
namespace App\Http\Controllers;

use App\Models\Hotel;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class HotelController extends Controller
{
    public function index(Request $request)
    {
        $hotels = Hotel::query()
            ->with(['destination', 'reviews'])
            ->when($request->stars, fn($q) => $q->where('stars', '>=', $request->stars))
            ->when($request->destination_id, fn($q) => $q->where('destination_id', $request->destination_id))
            ->orderBy('rating', 'desc')
            ->paginate(10);

        return response()->json($hotels);
    }

    public function show($id)
    {
        return response()->json(
            Hotel::with(['reviews.user'])->findOrFail($id)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'destination_id' => 'required|exists:destinations,id',
            'stars' => 'required|integer|between:1,5',
            'price_range' => 'required|in:$,$$,$$$,$$$$'
        ]);

        return response()->json(Hotel::create($validated), 201);
    }

    public function update(Request $request, $id)
    {
        $hotel = Hotel::findOrFail($id);
        $hotel->update($request->all());
        return response()->json($hotel);
    }

    public function destroy($id)
    {
        Hotel::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
