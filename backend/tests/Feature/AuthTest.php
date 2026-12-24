<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_as_traveler(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Test Traveler',
            'email' => 'traveler@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'traveler',
        ]);

        $response->assertCreated()
            ->assertJsonStructure([
                'user' => ['id', 'name', 'email', 'role'],
                'token',
            ]);

        $this->assertDatabaseHas('users', [
            'email' => 'traveler@example.com',
            'role' => 'traveler',
        ]);
    }

    public function test_professional_registration_creates_professional_profile(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Atlas Partner',
            'email' => 'partner@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'professional',
            'company_name' => 'Atlas Partner Studio',
            'professional_type' => 'guide',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.role', 'professional')
            ->assertJsonPath('user.professional.company_name', 'Atlas Partner Studio')
            ->assertJsonPath('user.professional.professional_type', 'guide')
            ->assertJsonPath('user.professional.verification_status', 'unverified');

        $this->assertDatabaseHas('professionals', [
            'company_name' => 'Atlas Partner Studio',
            'professional_type' => 'guide',
            'verification_status' => 'unverified',
        ]);
    }

    public function test_professional_registration_requires_professional_details(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Incomplete Partner',
            'email' => 'incomplete@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'professional',
        ])->assertUnprocessable();
    }

    public function test_user_cannot_register_as_admin(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Bad Actor',
            'email' => 'bad@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'admin',
        ]);

        $response->assertUnprocessable();
        $this->assertDatabaseMissing('users', ['email' => 'bad@example.com']);
    }

    public function test_login_returns_token(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('password123'),
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password123',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['user', 'token'])
            ->assertJsonPath('user.email', $user->email);
    }

    public function test_wrong_password_returns_401(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('password123'),
        ]);

        $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'wrongpassword',
        ])->assertUnauthorized();
    }

    public function test_json_throttle_responses_keep_too_many_requests_status(): void
    {
        $client = $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.44']);

        for ($attempt = 1; $attempt <= 10; $attempt++) {
            $client->postJson('/api/auth/login', [
                'email' => "missing-{$attempt}@example.com",
                'password' => 'wrongpassword',
            ])->assertUnauthorized();
        }

        $client->postJson('/api/auth/login', [
            'email' => 'missing-final@example.com',
            'password' => 'wrongpassword',
        ])
            ->assertTooManyRequests()
            ->assertJsonPath('message', 'Too Many Attempts.');
    }
}
