<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_current_user_and_profile_use_resource_shape(): void
    {
        $user = User::factory()->create([
            'role' => 'traveler',
            'avatar' => 'https://example.com/avatar.jpg',
        ]);

        $user->profile()->create([
            'avatar' => 'https://example.com/profile-avatar.jpg',
            'bio' => 'Travel writer and guide collector.',
            'website' => 'https://example.com',
        ]);

        Sanctum::actingAs($user);

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.email', $user->email)
            ->assertJsonPath('data.profile.bio', 'Travel writer and guide collector.');

        $this->getJson('/api/user/profile')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.email', $user->email)
            ->assertJsonPath('profile.avatar', 'https://example.com/profile-avatar.jpg')
            ->assertJsonPath('profile.website', 'https://example.com');
    }

    public function test_user_can_update_account_and_profile_fields(): void
    {
        $user = User::factory()->create(['role' => 'traveler']);
        Sanctum::actingAs($user);

        $this->putJson('/api/user/profile', [
            'name' => 'Updated Traveler',
            'email' => 'updated@example.com',
            'avatar' => 'https://example.com/new-avatar.jpg',
            'bio' => 'I plan quiet cultural journeys.',
            'website' => 'https://traveler.example.com',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Traveler')
            ->assertJsonPath('data.email', 'updated@example.com')
            ->assertJsonPath('data.avatar', 'https://example.com/new-avatar.jpg')
            ->assertJsonPath('data.profile.bio', 'I plan quiet cultural journeys.')
            ->assertJsonPath('data.profile.website', 'https://traveler.example.com');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'updated@example.com',
            'avatar' => 'https://example.com/new-avatar.jpg',
        ]);

        $this->assertDatabaseHas('profiles', [
            'user_id' => $user->id,
            'bio' => 'I plan quiet cultural journeys.',
            'website' => 'https://traveler.example.com',
        ]);
    }

    public function test_profile_email_must_remain_unique(): void
    {
        $user = User::factory()->create(['role' => 'traveler']);
        $other = User::factory()->create(['email' => 'taken@example.com']);

        Sanctum::actingAs($user);

        $this->putJson('/api/user/profile', [
            'email' => $other->email,
        ])->assertUnprocessable();
    }
}
