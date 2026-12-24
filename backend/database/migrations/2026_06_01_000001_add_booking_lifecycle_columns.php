<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('payment_reference')->nullable()->after('payment_status');
            $table->timestamp('confirmed_at')->nullable()->after('payment_reference');
            $table->timestamp('rejected_at')->nullable()->after('confirmed_at');
            $table->timestamp('cancelled_at')->nullable()->after('rejected_at');
            $table->timestamp('paid_at')->nullable()->after('cancelled_at');
            $table->timestamp('refunded_at')->nullable()->after('paid_at');
            $table->index(['payment_reference'], 'bookings_payment_reference_idx');
            $table->index(['paid_at', 'refunded_at'], 'bookings_payment_lifecycle_idx');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_payment_reference_idx');
            $table->dropIndex('bookings_payment_lifecycle_idx');
            $table->dropColumn([
                'payment_reference',
                'confirmed_at',
                'rejected_at',
                'cancelled_at',
                'paid_at',
                'refunded_at',
            ]);
        });
    }
};
