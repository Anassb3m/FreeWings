<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DestinationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('destinations')->insert([
            [
                'name' => 'Jungfrau Region',
                'description' => 'Iconic Swiss alpine destination',
                'latitude' => 46.5369,
                'longitude' => 7.9623,
                'region' => 'Bernese Oberland',
                'created_at' => now(),
                'updated_at' => now()
            ]
        ]);
    
        DB::table('tags')->insert([
            [
                'name' => 'family-friendly',
                'slug' => 'family-friendly', // Explicit slug
                'created_at' => now(),
                'updated_at' => now()
            ],
            [
                'name' => 'winter-sports',
                'slug' => 'winter-sports',
                'created_at' => now(),
                'updated_at' => now()
            ]
        ]);
    
        DB::table('taggables')->insert([
            [
                'tag_id' => 1,
                'taggable_type' => 'App\Models\Tour',
                'taggable_id' => 1
            ]
        ]);
    }
}
