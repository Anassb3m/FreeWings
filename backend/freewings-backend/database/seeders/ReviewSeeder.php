<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ReviewSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('reviews')->insert([
            [
                'user_id' => 1,
                'reviewable_type' => 'App\Models\Tour',
                'reviewable_id' => 1,
                'rating' => 5,
                'comment' => 'Exceptional guides and organization',
                'created_at' => now(),
                'updated_at' => now()
            ]
        ]);
    
        // DB::table('moderation_logs')->insert([
        //     [
        //         'moderator_id' => 1,
        //         'action_type' => 'user ban',
        //         'target_type' => 'App\Models\User',
        //         'ip_address' => '192.168.1.100',
        //         'created_at' => now(),
        //         'updated_at' => now()
        //     ]
        // ]);
    }
}
