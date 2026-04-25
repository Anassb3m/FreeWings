<?php

namespace Database\Seeders;

use App\Models\Professional;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class ProfessionalSeeder extends Seeder
{
    const PROFESSIONAL_DATA = [
        [
            'user' => [
                'name' => 'Atlas Guides',
                'email' => 'guides@atlasexpeditions.ma',
                'type' => 'professional'
            ],
            'professional' => [
                'company_name' => 'Atlas Desert Expeditions',
                'type' => 'guide',
                'license_number' => 'MOR-GD-',
            ]
        ],
        [
            'user' => [
                'name' => 'Fes Culture Team',
                'email' => 'contact@fesculture.com',
                'type' => 'professional'
            ],
            'professional' => [
                'company_name' => 'Fes Cultural Journeys',
                'type' => 'agency',
                'license_number' => 'MOR-AG-',
            ]
        ]
    ];

    public function run()
    {
        // Batch insert users
        $users = array_map(function($data) {
            return [
                'name' => $data['user']['name'],
                'email' => $data['user']['email'],
                'password' => Hash::make('secret'), // Generic password
                'type' => $data['user']['type'],
                'created_at' => now(),
                'updated_at' => now()
            ];
        }, self::PROFESSIONAL_DATA);

        User::insert($users);

        // Batch insert professionals
        $professionals = array_map(function($data) {
            $userId = User::where('email', $data['user']['email'])->value('id');
            
            return [
                'user_id' => $userId,
                'company_name' => $data['professional']['company_name'],
                'type' => $data['professional']['type'],
                'license_number' => $data['professional']['license_number'].mt_rand(1000,9999),
                'verification_status' => 'verified',
                'created_at' => now(),
                'updated_at' => now()
            ];
        }, self::PROFESSIONAL_DATA);

        Professional::insert($professionals);
    }
}
