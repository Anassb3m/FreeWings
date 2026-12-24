<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Destination featured hotels pivot table
        Schema::create('destination_featured_hotels', function (Blueprint $table) {
            $table->foreignUuid('destination_id')->constrained('destinations')->cascadeOnDelete();
            $table->foreignUuid('hotel_id')->constrained('hotels')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['destination_id', 'hotel_id']);
        });

        // Destination top activities pivot table
        Schema::create('destination_top_activities', function (Blueprint $table) {
            $table->foreignUuid('destination_id')->constrained('destinations')->cascadeOnDelete();
            $table->foreignUuid('activity_id')->constrained('activities')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['destination_id', 'activity_id']);
        });

        // Activity guides pivot table
        Schema::create('activity_guides', function (Blueprint $table) {
            $table->foreignUuid('activity_id')->constrained('activities')->cascadeOnDelete();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['activity_id', 'user_id']);
        });

        // Activity schedules table
        Schema::create('activity_schedules', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('activity_id')->constrained('activities')->cascadeOnDelete();
            $table->time('start_time');
            $table->time('end_time');
            $table->integer('max_participants')->default(10);
            $table->timestamps();
        });

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('activity_schedules');
        Schema::dropIfExists('activity_guides');
        Schema::dropIfExists('destination_top_activities');
        Schema::dropIfExists('destination_featured_hotels');
    }
};
