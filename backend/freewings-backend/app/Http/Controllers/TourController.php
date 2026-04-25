<?php 

// app/Http/Controllers/API/TourController.php
namespace App\Http\Controllers;

use App\Models\Tour;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class TourController extends Controller
{
    public function index(Request $request)
    {
        $tours = Tour::query()
            ->with('destination')
            ->when($request->duration, fn($q, $d) => $q->where('duration', $d))
            ->when($request->price_range, fn($q, $p) => $q->whereBetween('price', explode(',', $p)))
            ->paginate(10);

        return response()->json($tours);
    }

    public function show($id)
    {
        // return response()->json(
        //     Tour::with(['reviews'])->findOrFail($id)
        // );
        $tours = Tour::query()
            ->with('reviews')->get();
        return response()->json($tours);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'destination_id' => 'required|exists:destinations,id',
            'price' => 'required|numeric',
            'duration' => 'required|integer'
        ]);

        return response()->json(Tour::create($validated), 201);
    }

    public function update(Request $request, $id)
    {
        $tour = Tour::findOrFail($id);
        $tour->update($request->all());
        return response()->json($tour);
    }

    public function destroy($id)
    {
        Tour::findOrFail($id)->delete();
        return response()->json(null, 204);
    }

    public function featured()
{
    $tours = Tour::where('is_featured', true)
        ->orderBy('created_at', 'desc')
        ->paginate(request('limit', 3));
    
    return response()->json([
        'success' => true,
        'data' => $tours
    ]);
}

    public function reviews($id){
        $destination = Tour::find($id);
        return response()->json($destination->reviews);
    }

}
