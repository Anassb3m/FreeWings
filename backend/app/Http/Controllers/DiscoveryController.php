<?php

namespace App\Http\Controllers;

use App\Services\DiscoverySearchService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class DiscoveryController extends Controller
{
    public function __construct(private readonly DiscoverySearchService $discoverySearch)
    {
    }

    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'q' => ['sometimes', 'nullable', 'string', 'min:2', 'max:120'],
                'types' => ['sometimes', 'string', 'max:80'],
                'bbox' => ['sometimes', 'string', 'regex:/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/'],
                'west' => ['required_with:south,east,north', 'numeric', 'between:-180,180'],
                'south' => ['required_with:west,east,north', 'numeric', 'between:-90,90'],
                'east' => ['required_with:west,south,north', 'numeric', 'between:-180,180'],
                'north' => ['required_with:west,south,east', 'numeric', 'between:-90,90'],
                'center_lat' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
                'center_lng' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
                'min_rating' => ['sometimes', 'nullable', 'numeric', 'between:0,5'],
                'max_price' => ['sometimes', 'nullable', 'numeric', 'min:0'],
                'region' => ['sometimes', 'nullable', 'string', 'max:120'],
                'category' => ['sometimes', 'nullable', 'string', 'max:120'],
                'amenities' => ['sometimes', 'nullable', 'string', 'max:240'],
                'min_stars' => ['sometimes', 'nullable', 'numeric', 'between:0,5'],
                'max_duration' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:60'],
                'sort' => ['sometimes', 'nullable', 'string', 'in:recommended,distance,rating,price_asc,price_desc,newest'],
                'cluster_precision' => ['sometimes', 'nullable', 'integer', 'between:1,5'],
                'per_type' => ['sometimes', 'integer', 'between:1,60'],
            ]);

            return response()->json($this->discoverySearch->search($validated, $request));
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Discovery search failed');
        }
    }
}
