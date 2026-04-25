<?php 

// app/Http/Controllers/API/SearchController.php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\{Destination, Hotel, Tour, Activity};

class SearchController extends Controller
{
    public function unifiedSearch(Request $request)
    {
        $query = $request->q;
        $type = $request->type;
        $results = [];

        $searchables = [
            'destinations' => Destination::class,
            'hotels' => Hotel::class,
            'tours' => Tour::class,
            'activities' => Activity::class,
        ];

        foreach ($searchables as $key => $model) {
            if (!$type || $type === $key) {
                $results[$key] = $model::query()
                    ->when($key === 'destinations', fn($q) => $q)
                    ->when($key === 'hotels', fn($q) => $q)
                    ->where(function($q) use ($query, $key) {
                        $q->where('name', 'LIKE', "%{$query}%")
                          ->orWhere('description', 'LIKE', "%{$query}%");
                        
                        if ($key === 'destinations') {
                            $q->orWhere('highlights', 'LIKE', "%{$query}%");
                        }
                    })
                    ->when($request->has('rating'), fn($q) => $q->where('rating', '>=', $request->rating))
                    ->paginate(5);
            }
        }

        return response()->json([
            'query' => $query,
            'filters' => $request->all(),
            'results' => $results
        ]);
    }
}
