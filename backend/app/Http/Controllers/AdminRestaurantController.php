<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use Illuminate\Http\Request;

class AdminRestaurantController extends Controller
{
    public function index()
    {
        return Restaurant::with(['destination'])
            ->filter(request(['type', 'price_range', 'rating']))
            ->orderBy(request('sort', 'created_at'), 'desc')
            ->paginate(15)
            ->through(function ($restaurant) {
                return $restaurant->append(['popular_dishes', 'reservation_stats']);
            });
    }

    public function store(Request $request)
    {
        $restaurant = Restaurant::create([
            'name' => $request->name,
            'destination_id' => $request->destination_id,
            'cuisine_type' => $request->cuisine_type,
            'price_range' => $request->price_range,
            'operating_hours' => $request->operating_hours,
            'dietary_info' => $request->dietary_info
        ]);

        $this->manageRelations($restaurant, $request);
        return response()->json($restaurant->load('media'), 201);
    }

    public function update(Request $request, Restaurant $restaurant)
    {
        $restaurant->update($request->only([
            'name', 'destination_id', 'cuisine_type', 'price_range', 
        ]));
        
        $this->manageRelations($restaurant, $request);
        return response()->json($restaurant->fresh()->load(['menuItems', 'chef']));
    }

    public function destroy(Restaurant $restaurant)
    {
        $restaurant->delete();
        return response()->noContent();
    }
}
