<?php

namespace App\Console\Commands;

use App\Models\Booking;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class CompleteExpiredBookings extends Command
{
    protected $signature = 'booking:complete-past';

    protected $description = 'Mark confirmed+paid bookings as completed after their end date has passed';

    public function handle(): int
    {
        $bookings = Booking::where('status', Booking::STATUS_CONFIRMED)
            ->where('payment_status', Booking::PAYMENT_PAID)
            ->where(function ($query) {
                $query->whereDate('end_date', '<', today())
                    ->orWhere(function ($q) {
                        $q->whereNull('end_date')
                            ->whereDate('start_date', '<', today());
                    });
            })
            ->get();

        $count = 0;

        foreach ($bookings as $booking) {
            $booking->update([
                'status' => Booking::STATUS_COMPLETED,
                'meta' => array_merge($booking->meta ?? [], [
                    'lifecycle_events' => array_merge(
                        data_get($booking->meta, 'lifecycle_events', []),
                        [[
                            'event' => 'auto_completed',
                            'at' => now()->toIso8601String(),
                            'actor_type' => 'system',
                        ]]
                    ),
                ]),
            ]);
            $count++;
        }

        $this->info("Completed {$count} expired booking(s).");
        Log::info("booking:complete-past — marked {$count} booking(s) as completed.");

        return self::SUCCESS;
    }
}
