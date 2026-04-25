<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Support\Collection;
use App\Models\User;

class PlatformAnalyticsService
{
    /**
     * Get user metric trends with flexible time granularity
     *
     * @param string $granularity  Time interval ('hourly','daily','weekly','monthly')
     * @param int|null $periods  Optional: Specific number of periods to analyze
     * @return array
     */
    public function getMetricTrend(
        string $granularity = 'daily',
        ?int $periods = null
    ): array {
        // Validate and normalize granularity
        $granularity = $this->validateGranularity($granularity);
        
        $endDate = Carbon::now();
        $startDate = $this->calculateStartDate($granularity, $endDate, $periods);
        
        $userData = $this->fetchUserTrendData($startDate, $endDate, $granularity);
        
        return [
            'metric' => 'users',
            'granularity' => $granularity,
            'range' => [
                'start' => $startDate->toDateTimeString(),
                'end' => $endDate->toDateTimeString()
            ],
            'data' => $userData,
            'stats' => $this->calculateStats($userData)
        ];
    }

    protected function validateGranularity(string $granularity): string
    {
        return in_array($granularity, ['hourly', 'daily', 'weekly', 'monthly']) 
            ? $granularity 
            : 'daily';
    }

    protected function calculateStartDate(
        string $granularity,
        Carbon $endDate,
        ?int $periods
    ): Carbon {
        if ($periods !== null) {
            return match($granularity) {
                'hourly' => $endDate->copy()->subHours($periods),
                'daily' => $endDate->copy()->subDays($periods),
                'weekly' => $endDate->copy()->subWeeks($periods),
                'monthly' => $endDate->copy()->subMonths($periods),
            };
        }

        // Default time ranges
        return match($granularity) {
            'hourly' => $endDate->copy()->subDay(),
            'daily' => $endDate->copy()->subMonth(),
            'weekly' => $endDate->copy()->subQuarter(),
            'monthly' => $endDate->copy()->subYear(),
        };
    }

    protected function fetchUserTrendData(
        Carbon $startDate,
        Carbon $endDate,
        string $granularity
    ): Collection {
        return User::whereBetween('created_at', [$startDate, $endDate])
            ->selectRaw($this->getSqlDateExpression($granularity) . ' as period, count(*) as count')
            ->groupBy('period')
            ->orderBy('period')
            ->get()
            ->mapWithKeys(fn ($item) => [$item->period => $item->count]);
    }

    protected function getSqlDateExpression(string $granularity): string
    {
        return match($granularity) {
            'hourly' => "DATE_FORMAT(created_at, '%Y-%m-%d %H:00')",
            'daily' => "DATE(created_at)",
            'weekly' => "CONCAT(YEAR(created_at), '-', LPAD(WEEK(created_at, 3), 2, '0'))",
            'monthly' => "DATE_FORMAT(created_at, '%Y-%m')",
            default => "DATE(created_at)"
        };
    }

    protected function calculateStats(Collection $data): array
    {
        $values = $data->values();
        
        return [
            'total' => $values->sum(),
            'average' => $values->avg(),
            'max' => $values->max(),
            'min' => $values->min(),
            'growth_rate' => $this->calculateGrowthRate($values)
        ];
    }

    protected function calculateGrowthRate(Collection $values): ?float
    {
        if ($values->count() < 2) return null;
        
        $first = $values->first();
        $last = $values->last();
        
        return $first != 0 
            ? round(($last - $first) / $first * 100, 2)
            : null;
    }
}
