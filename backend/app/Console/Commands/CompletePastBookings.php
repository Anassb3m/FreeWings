<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Booking;

class CompletePastBookings extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'booking:complete-past';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Mark confirmed bookings whose end_date has passed as completed';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $count = Booking::where('status', Booking::STATUS_CONFIRMED)
            ->where(function ($query) {
                $query->whereNotNull('end_date')->whereDate('end_date', '<', today())
                      ->orWhere(function ($q) {
                          $q->whereNull('end_date')->whereDate('start_date', '<', today());
                      });
            })
            ->update(['status' => Booking::STATUS_COMPLETED]);

        $this->info("Successfully marked {$count} bookings as completed.");
    }
}
