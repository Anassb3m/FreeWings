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
        Schema::create('moderation_logs', function (Blueprint $table) {
            $table->id();
            $table->string('action_type'); // e.g., 'content_approval', 'user_ban'
            $table->unsignedBigInteger('target_id');
            $table->string('target_type'); // Polymorphic relation (e.g., 'App\Models\Blog')
            $table->foreignId('moderator_id')->constrained('users');
            $table->string('status')->default('pending'); // [pending, approved, rejected]
            $table->text('notes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('moderation_logs');
    }
};
