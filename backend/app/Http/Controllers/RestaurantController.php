<?php 
// app/Http/Controllers/API/RestaurantController.php
namespace App\Http\Controllers;

use App\Models\Restaurant;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class RestaurantController extends Controller
{
    public function index(Request $request)
    {
        $restaurants = Restaurant::query()
            ->with(['destination', 'reviews'])
            ->when($request->cuisine, fn($q) => $q->where('cuisine_type', $request->cuisine))
            ->when($request->rating, fn($q) => $q->where('rating', '>=', $request->rating))
            ->paginate(10);

        return response()->json($restaurants);
    }

    public function show($id)
    {
        return response()->json(
            Restaurant::with(['reviews.user'])->findOrFail($id)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'destination_id' => 'required|exists:destinations,id',
            'cuisine_type' => 'required|string',
            'price_range' => 'required|in:$,$$,$$$,$$$$'
        ]);

        return response()->json(Restaurant::create($validated), 201);
    }

    public function update(Request $request, $id)
    {
        $restaurant = Restaurant::findOrFail($id);
        $restaurant->update($request->all());
        return response()->json($restaurant);
    }

    public function destroy($id)
    {
        Restaurant::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
