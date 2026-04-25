<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Carbon;

class AdminSeeder extends Seeder
{
    const ADMIN_DATA = [
        [
            'name' => 'System Administrator',
            'email' => 'admin@travelplatform.ma',
            'type' => 'admin',
            'privileges' => json_encode([
                'user_management' => true,
                'content_moderation' => true,
                'system_config' => true
            ])
        ]
    ];

    public function run()
    {
        User::insert(
            array_map(function ($admin) {
                return [
                    'name' => $admin['name'],
                    'email' => $admin['email'],
                    'password' => Hash::make('SecureAdmin2025!'),
                    'type' => $admin['type'],
                    'meta' => $admin['privileges'],
                    'email_verified_at' => Carbon::now(),
                    'created_at' => Carbon::now(),
                    'updated_at' => Carbon::now()
                ];
            }, self::ADMIN_DATA)
        );
    }
}
