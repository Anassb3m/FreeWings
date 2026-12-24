<?php

namespace Tests\Feature;

use App\Models\ModerationLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminUserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_search_paginated_users_with_email_visible(): void
    {
        Sanctum::actingAs(User::factory()->create([
            'role' => 'admin',
            'name' => 'Admin Operator',
            'email' => 'operator@example.test',
        ]));

        $matched = User::factory()->create([
            'name' => 'Amina Atlas',
            'email' => 'amina@example.com',
            'role' => 'traveler',
        ]);

        User::factory()->create([
            'name' => 'Unrelated User',
            'email' => 'other@example.com',
            'role' => 'professional',
        ]);

        $this->getJson('/api/admin/users?search=amina')
            ->assertOk()
            ->assertJsonPath('data.0.id', $matched->id)
            ->assertJsonPath('data.0.email', 'amina@example.com')
            ->assertJsonPath('meta.total', 1);
    }

    public function test_non_admin_cannot_list_users(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));

        $this->getJson('/api/admin/users')->assertForbidden();
    }

    public function test_admin_can_filter_users_by_role_and_limit_page_size(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        User::factory()->count(2)->create(['role' => 'professional']);
        User::factory()->count(3)->create(['role' => 'traveler']);

        $this->getJson('/api/admin/users?role=professional&per_page=1')
            ->assertOk()
            ->assertJsonPath('data.0.role', 'professional')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 1);
    }

    public function test_admin_user_index_rejects_invalid_filters(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->getJson('/api/admin/users?role=superadmin&per_page=500')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['role', 'per_page']);
    }

    public function test_admin_can_suspend_user_and_existing_tokens_are_blocked(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $traveler = User::factory()->create([
            'role' => 'traveler',
            'email' => 'suspend-me@example.com',
        ]);
        $traveler->createToken('existing')->plainTextToken;

        Sanctum::actingAs($admin);

        $this->putJson("/api/admin/users/{$traveler->id}", [
            'account_status' => 'suspended',
            'note' => 'Suspicious marketplace behavior.',
        ])
            ->assertOk()
            ->assertJsonPath('data.meta.account_status', 'suspended');

        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'admin_user_update',
            'target_id' => $traveler->id,
            'moderator_id' => $admin->id,
            'status' => 'approved',
        ]);

        $this->assertSame(0, $traveler->tokens()->count());

        Sanctum::actingAs($traveler->fresh());

        $this->getJson('/api/user/bookings')
            ->assertForbidden()
            ->assertJsonPath('message', 'This account has been suspended. Contact FreeWings support for review.');

        $this->postJson('/api/auth/login', [
            'email' => 'suspend-me@example.com',
            'password' => 'password',
        ])->assertForbidden();
    }

    public function test_admin_can_reactivate_suspended_user(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $traveler = User::factory()->create([
            'role' => 'traveler',
            'meta' => ['account_status' => 'suspended'],
        ]);

        $this->putJson("/api/admin/users/{$traveler->id}", [
            'account_status' => 'active',
        ])
            ->assertOk()
            ->assertJsonPath('data.meta.account_status', 'active');
    }

    public function test_admin_role_change_to_professional_creates_profile_and_audit_log(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);
        $traveler = User::factory()->create(['role' => 'traveler']);

        $this->putJson("/api/admin/users/{$traveler->id}", [
            'role' => 'professional',
            'note' => 'Partner onboarding approved manually.',
        ])
            ->assertOk()
            ->assertJsonPath('data.role', 'professional')
            ->assertJsonPath('data.professional.verification_status', 'unverified');

        $this->assertDatabaseHas('professionals', [
            'user_id' => $traveler->id,
            'verification_status' => 'unverified',
        ]);
        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'admin_user_update',
            'target_id' => $traveler->id,
            'moderator_id' => $admin->id,
        ]);
    }

    public function test_admin_cannot_suspend_or_demote_self(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $this->putJson("/api/admin/users/{$admin->id}", [
            'account_status' => 'suspended',
        ])->assertConflict();

        $this->putJson("/api/admin/users/{$admin->id}", [
            'role' => 'traveler',
        ])->assertConflict();
    }

    public function test_admin_can_retire_user_without_hard_deleting_history(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);
        $traveler = User::factory()->create(['role' => 'traveler']);

        $this->deleteJson("/api/admin/users/{$traveler->id}")
            ->assertAccepted()
            ->assertJsonPath('data.meta.account_status', 'suspended');

        $this->assertDatabaseHas('users', [
            'id' => $traveler->id,
            'email' => $traveler->email,
        ]);
        $this->assertSame(1, ModerationLog::where('action_type', 'admin_user_retire')->where('target_id', $traveler->id)->count());
    }
}
