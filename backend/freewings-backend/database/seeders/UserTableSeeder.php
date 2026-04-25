<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('users')->insert([
            [
                'name' => 'Adventure Co',
                'email' => 'guide@adventureco.com',
                'email_verified_at' => now(),
                'password' => Hash::make('GuidePass456!'),
                'created_at' => now(),
                'updated_at' => now()
            ],
            [
                'name' => 'Mountain Hotels',
                'email' => 'info@mountainhotels.ch',
                'email_verified_at' => now(),
                'password' => Hash::make('HotelPass789!'),
                'created_at' => now(),
                'updated_at' => now()
            ]
        ]);
    
        DB::table('professionals')->insert([
            [
                'user_id' => 1,
                'company_name' => 'Alpine Adventure Co',
                'type' => 'agency',
                'license_number' => 'LIC-2024-ALP',
                'created_at' => now(),
                'updated_at' => now()
            ]
        ]);
    }
}
