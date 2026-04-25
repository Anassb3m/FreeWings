<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Hotel;
use Illuminate\Http\Request;

class AdminHotelController extends Controller
{
    public function index()
    {
        return Hotel::with(['rooms', 'amenities', 'destination'])
            ->filter(request(['stars', 'chain', 'availability']))
            ->orderBy(request('sort', 'rating'), 'desc')
            ->paginate(15)
            ->through(function ($hotel) {
                return $hotel->append(['occupancy_rate', 'revenue_stats']);
            });
    }

    public function store(Request $request)
    {
        $hotel = Hotel::create([
            'name' => $request->name,
            'destination_id' => $request->destination_id,
            'star_rating' => $request->star_rating,
            'description' => $request->description,
            'geo_location' => $request->geo_location,
            'policy_data' => $request->policy_data
        ]);

        $this->syncRelations($hotel, $request);
        return response()->json($hotel->load('media'), 201);
    }

    public function update(Request $request, Hotel $hotel)
    {
        $hotel->update($request->only([
            'name', 'destination_id', 'rating', 'description'
        ]));
        
        $this->syncRelations($hotel, $request);
        return response()->json($hotel->fresh());
    }

    public function destroy(Hotel $hotel)
    {
        $hotel->cascadeDelete();
        return response()->noContent();
    }
}
