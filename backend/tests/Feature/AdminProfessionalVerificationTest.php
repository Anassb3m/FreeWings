<?php

namespace Tests\Feature;

use App\Models\Destination;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminProfessionalVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_list_pending_professional_verifications_with_private_fields(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $pending = Professional::factory()->create([
            'license_number' => 'MA-PENDING-001',
            'verification_status' => 'pending',
            'verification_document' => 'professional-docs/license.pdf',
        ]);

        Professional::factory()->create([
            'verification_status' => 'verified',
        ]);

        $this->getJson('/api/admin/professionals/pending')
            ->assertOk()
            ->assertJsonPath('data.0.id', $pending->id)
            ->assertJsonPath('data.0.license_number', 'MA-PENDING-001')
            ->assertJsonPath('data.0.verification_document', 'professional-docs/license.pdf')
            ->assertJsonPath('data.0.user.email', $pending->user->email)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_admin_can_approve_and_reject_professional_verifications(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $toApprove = Professional::factory()->create([
            'verification_status' => 'pending',
        ]);
        $toReject = Professional::factory()->create([
            'verification_status' => 'pending',
        ]);

        $this->postJson("/api/admin/professionals/{$toApprove->id}/approve")
            ->assertOk()
            ->assertJsonPath('data.id', $toApprove->id)
            ->assertJsonPath('data.verification_status', 'verified');

        $this->postJson("/api/admin/professionals/{$toReject->id}/reject")
            ->assertOk()
            ->assertJsonPath('data.id', $toReject->id)
            ->assertJsonPath('data.verification_status', 'rejected');

        $this->assertDatabaseHas('professionals', [
            'id' => $toApprove->id,
            'verification_status' => 'verified',
        ]);
        $this->assertDatabaseHas('professionals', [
            'id' => $toReject->id,
            'verification_status' => 'rejected',
        ]);
    }

    public function test_rejecting_professional_pulls_their_active_and_pending_tours_from_public_inventory(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $professional = Professional::factory()->create([
            'verification_status' => 'pending',
        ]);
        $destination = Destination::create([
            'name' => 'Verification Coast',
            'description' => 'Fixture for professional rejection.',
            'region' => 'Souss-Massa',
            'latitude' => 30.4278,
            'longitude' => -9.5981,
            'image_urls' => [],
        ]);
        $activeTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Active Partner Tour',
            'description' => 'Currently public before rejection.',
            'duration' => 1,
            'price' => 250,
            'status' => 'active',
            'is_available' => true,
        ]);
        $pendingTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Pending Partner Tour',
            'description' => 'Waiting for listing review before partner rejection.',
            'duration' => 1,
            'price' => 250,
            'status' => 'pending',
            'is_available' => false,
        ]);
        $inactiveTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Archived Partner Tour',
            'description' => 'Already inactive before partner rejection.',
            'duration' => 1,
            'price' => 250,
            'status' => 'inactive',
            'is_available' => false,
        ]);

        $this->postJson("/api/admin/professionals/{$professional->id}/reject")
            ->assertOk()
            ->assertJsonPath('data.id', $professional->id)
            ->assertJsonPath('data.verification_status', 'rejected');

        $this->assertDatabaseHas('tours', [
            'id' => $activeTour->id,
            'status' => 'rejected',
            'is_available' => false,
        ]);
        $this->assertDatabaseHas('tours', [
            'id' => $pendingTour->id,
            'status' => 'rejected',
            'is_available' => false,
        ]);
        $this->assertDatabaseHas('tours', [
            'id' => $inactiveTour->id,
            'status' => 'inactive',
            'is_available' => false,
        ]);

        $this->getJson("/api/tours/{$activeTour->id}")->assertNotFound();
        $this->getJson("/api/tours/{$pendingTour->id}")->assertNotFound();
    }

    public function test_non_admin_cannot_moderate_professional_verifications(): void
    {
        $professional = Professional::factory()->create([
            'verification_status' => 'pending',
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));

        $this->getJson('/api/admin/professionals/pending')->assertForbidden();
        $this->postJson("/api/admin/professionals/{$professional->id}/approve")->assertForbidden();
    }

    public function test_admin_stats_include_pending_professional_verifications(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        Professional::factory()->count(2)->create([
            'verification_status' => 'pending',
        ]);
        Professional::factory()->create([
            'verification_status' => 'verified',
        ]);

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('professional_verifications_pending', 2);
    }
}
