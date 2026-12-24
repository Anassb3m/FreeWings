<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'account_status')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('account_status', 20)->default('active')->after('role');
                $table->index('account_status');
            });
        }

        // Backfill from meta->account_status JSON field where set
        DB::table('users')
            ->whereNotNull('meta')
            ->whereRaw("json_extract(meta, '$.account_status') IS NOT NULL")
            ->update(['account_status' => DB::raw("json_extract(meta, '$.account_status')")]);

        // Critical indexes for booking hot paths
        Schema::table('bookings', function (Blueprint $table) {
            $table->index(['bookable_id', 'bookable_type', 'status'], 'bookings_bookable_status_idx');
            $table->index(['user_id', 'status'], 'bookings_user_status_idx');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['account_status']);
            $table->dropColumn('account_status');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_bookable_status_idx');
            $table->dropIndex('bookings_user_status_idx');
        });
    }


};
