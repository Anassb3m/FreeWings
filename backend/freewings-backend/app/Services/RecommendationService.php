<?php
namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Facades\Log;

class RecommendationService 
{
    public function getPopularItems(int $limit = 5)
    {
        try {
            return Product::orderBy('views', 'DESC')
                         ->limit($limit)
                         ->get(['id', 'name', 'views', 'image_url']);
        } catch (\Exception $e) {
            Log::error("RecommendationService Error: " . $e->getMessage());
            return collect();
        }
    }

    public function getNewArrivals()
    {
        try {
            return Product::where('created_at', '>', now()->subDays(7))
                         ->orderBy('created_at', 'DESC')
                         ->limit(3)
                         ->get(['id', 'name', 'created_at']);
        } catch (\Exception $e) {
            Log::error("NewArrivals Error: " . $e->getMessage());
            return collect();
        }
    }
}
