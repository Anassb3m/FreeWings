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
        Schema::create('activities', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('destination_id')->constrained('destinations')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('category')->nullable();
            $table->json('included')->nullable();
            $table->integer('duration_minutes')->nullable();
            $table->json('image_urls')->nullable();
            $table->decimal('price', 10, 2)->nullable();
            $table->string('difficulty_level')->nullable();
            $table->decimal('base_price', 10, 2)->nullable();
            $table->integer('capacity')->nullable();
            $table->text('equipment_requirements')->nullable();
            $table->string('status')->default('active');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('activities');
    }
};
