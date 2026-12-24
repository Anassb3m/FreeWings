<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->index(['user_id', 'status', 'start_date'], 'bookings_user_status_start_idx');
            $table->index(['bookable_type', 'bookable_id', 'status', 'start_date'], 'bookings_bookable_status_start_idx');
            $table->index(['status', 'payment_status', 'created_at'], 'bookings_reconciliation_idx');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_user_status_start_idx');
            $table->dropIndex('bookings_bookable_status_start_idx');
            $table->dropIndex('bookings_reconciliation_idx');
        });
    }
};
