<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Professional>
 */
class ProfessionalFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory()->state(['role' => 'professional']),
            'company_name' => fake()->company(),
            'professional_type' => fake()->randomElement(['agency', 'guide', 'hotel', 'restaurant']),
            'license_number' => null,
            'verification_status' => 'unverified',
            'verification_document' => null,
            'schedule' => null,
        ];
    }
}
