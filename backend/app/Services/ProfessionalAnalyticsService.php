<?php
namespace App\Services;

use App\Models\UserActivity;
use Illuminate\Support\Facades\Log;

class ProfessionalAnalyticsService
{
    public function getUserEngagement(int $userId): array
    {
        try {
            return [
                'total_actions' => $this->countUserActions($userId),
                'last_month' => $this->countRecentActions($userId),
                'favorite_category' => $this->getTopCategory($userId)
            ];
        } catch (\Exception $e) {
            Log::error("Analytics Error: " . $e->getMessage());
            return $this->getFallbackData();
        }
    }

    private function countUserActions(int $userId): int
    {
        return UserActivity::where('user_id', $userId)->count();
    }

    private function countRecentActions(int $userId): int
    {
        return UserActivity::where('user_id', $userId)
                          ->where('created_at', '>', now()->subDays(30))
                          ->count();
    }

    private function getTopCategory(int $userId): ?string
    {
        return UserActivity::where('user_id', $userId)
                         ->groupBy('category')
                         ->orderByRaw('COUNT(*) DESC')
                         ->value('category');
    }

    private function getFallbackData(): array
    {
        return [
            'total_actions' => 0,
            'last_month' => 0,
            'favorite_category' => null
        ];
    }
}
