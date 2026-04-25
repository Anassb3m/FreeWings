<?php 
namespace App\Http\Controllers;

use App\Models\Destination;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Auth\Access\Gate;

class DestinationController extends Controller
{
    public function index(Request $request)
    {
        $query = Destination::query()
            ->with(['hotels', 'activities', 'tours']);

        // Basic filtering
        if ($request->has('region')) {
            $query->where('region', $request->region);
        }

        if ($request->has('category')) {
            $query->where('category', $request->category);
        }

        return response()->json($query->paginate(10));
    }

    public function show($id)
    {
        $destination = Destination::with([
            'hotels', 
            'activities', 
            'tours',
            'reviews.user'
        ])->findOrFail($id);

        return response()->json($destination);
    }

    public function store(Request $request)
    {
        $this->authorize('create');
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'location' => 'required|string',
            'region' => 'required|string',
            'category' => 'required|in:adventure,cultural,culinary'
        ]);

        $destination = Destination::create($validated);
        return response()->json($destination, 201);
    }

    public function update(Request $request, $id)
    {
        $destination = Destination::findOrFail($id);
        
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'location' => 'sometimes|string',
            'region' => 'sometimes|string',
            'category' => 'sometimes|in:adventure,cultural,culinary'
        ]);

        $destination->update($validated);
        return response()->json($destination);
    }

    public function destroy($id)
    {
        Destination::findOrFail($id)->delete();
        return response()->json(null, 204);
    }

    public function reviews($id){
        $destination = Destination::find($id);
        return response()->json($destination->reviews);
    }
 
    public function featured()
    {
        $destinations = Destination::orderBy('created_at', 'desc')->limit(6)->get();
        
        return response()->json($destinations);
    }

}
