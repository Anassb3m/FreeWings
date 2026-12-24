<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('payment_provider')->nullable()->after('payment_status');
            $table->string('payment_order_id')->nullable()->after('payment_provider');
            $table->string('payment_gateway_status')->nullable()->after('payment_order_id');
            $table->string('payment_authorization_code')->nullable()->after('payment_gateway_status');
            $table->index(['payment_provider', 'payment_order_id'], 'bookings_payment_provider_order_idx');
        });

        Schema::create('payment_events', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('provider');
            $table->string('event_id');
            $table->foreignUuid('booking_id')->nullable()->constrained('bookings')->nullOnDelete();
            $table->string('event_type');
            $table->string('status')->default('received');
            $table->json('payload')->nullable();
            $table->timestamp('received_at')->useCurrent();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->unique(['provider', 'event_id'], 'payment_events_provider_event_unique');
            $table->index(['booking_id', 'status'], 'payment_events_booking_status_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_events');

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_payment_provider_order_idx');
            $table->dropColumn([
                'payment_provider',
                'payment_order_id',
                'payment_gateway_status',
                'payment_authorization_code',
            ]);
        });
    }
};
