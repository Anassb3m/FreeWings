<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TourSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('tours')->insert([
            [
                'destination_id' => 1, // Valid destination ID
                'professional_id' => 1,
                'title' => 'Glacier Hiking Experience',
                'description' => 'Full-day guided glacier tour',
                'price' => 450.00,
                'duration_days' => 2,
                'capacity'=> 16,
                'meeting_point' => 'Jungfrau Station',
                'created_at' => now(),
                'updated_at' => now()
            ]
        ]);
    
        DB::table('activities')->insert([
            [
                'destination_id'=> 1,
                'title' => 'Via Ferrata Climbing',
                'description' => 'Protected climbing route',
                'price' => 120.00,
                'duration_minutes' => 180,
                'category' => 'adventure',
                'created_at' => now(),
                'updated_at' => now()
            ]
        ]);
    }
}
