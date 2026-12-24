<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Destination;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfessionalTourManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_professional_can_create_tour_with_legacy_image_url_normalized(): void
    {
        [$user, $destination] = $this->professionalWithDestination();
        Sanctum::actingAs($user);

        $this->postJson('/api/professional/tours', [
            'destination_id' => $destination->id,
            'title' => 'Blue Medina Walk',
            'description' => 'A slow guided route through the old streets.',
            'price' => 350,
            'duration_days' => 2,
            'capacity' => 8,
            'meeting_point' => 'Main square',
            'image_url' => 'https://example.com/blue-medina.jpg',
        ])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Blue Medina Walk')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.image_url', 'https://example.com/blue-medina.jpg')
            ->assertJsonPath('data.image_urls.0', 'https://example.com/blue-medina.jpg');

        $this->assertDatabaseHas('tours', [
            'title' => json_encode(['en' => 'Blue Medina Walk'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'status' => 'pending',
        ]);
    }

    public function test_professional_tour_listing_uses_resource_shape(): void
    {
        [$user, $destination, $professional] = $this->professionalWithDestination();
        Sanctum::actingAs($user);

        Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Atlas Day Trek',
            'description' => 'Mountain villages and lunch with a guide.',
            'duration' => 1,
            'capacity' => 10,
            'meeting_point' => 'Hotel pickup',
            'price' => 450,
            'status' => 'pending',
            'image_urls' => ['https://example.com/atlas.jpg'],
        ]);

        $this->getJson('/api/professional/tours')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Atlas Day Trek')
            ->assertJsonPath('data.0.status', 'pending')
            ->assertJsonPath('data.0.image_url', 'https://example.com/atlas.jpg')
            ->assertJsonPath('data.0.destination_id', $destination->id)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_professional_cannot_update_another_professionals_tour(): void
    {
        [$ownerUser, $destination, $ownerProfessional] = $this->professionalWithDestination();
        [, , $otherProfessional] = $this->professionalWithDestination();

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $ownerProfessional->id,
            'title' => 'Private Tour',
            'description' => 'Owner-managed listing.',
            'duration' => 1,
            'capacity' => 4,
            'meeting_point' => 'Station',
            'price' => 500,
            'image_urls' => [],
        ]);

        Sanctum::actingAs($otherProfessional->user);

        $this->putJson("/api/professional/tours/{$tour->id}", ['title' => 'Hijacked Tour'])
            ->assertNotFound();

        $this->assertDatabaseHas('tours', [
            'id' => $tour->id,
            'title' => json_encode(['en' => 'Private Tour'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);

        Sanctum::actingAs($ownerUser);

        $this->putJson("/api/professional/tours/{$tour->id}", [
            'title' => 'Private Tour Updated',
            'image_url' => 'https://example.com/private.jpg',
        ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Private Tour Updated')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.image_url', 'https://example.com/private.jpg');
    }

    public function test_professional_update_returns_active_listing_to_pending_review(): void
    {
        [$user, $destination, $professional] = $this->professionalWithDestination();
        Sanctum::actingAs($user);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Approved Tour',
            'description' => 'Already approved listing.',
            'duration' => 1,
            'capacity' => 4,
            'meeting_point' => 'Station',
            'price' => 500,
            'status' => 'active',
            'is_available' => true,
            'image_urls' => [],
        ]);

        $this->putJson("/api/professional/tours/{$tour->id}", [
            'description' => 'New itinerary details that require review.',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('tours', [
            'id' => $tour->id,
            'status' => 'pending',
            'is_available' => false,
        ]);
    }

    public function test_professional_delete_archives_tour_with_active_bookings(): void
    {
        [$user, $destination, $professional] = $this->professionalWithDestination();
        $traveler = User::factory()->create(['role' => 'traveler']);
        Sanctum::actingAs($user);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Booked Tour',
            'description' => 'Listing with future bookings.',
            'duration' => 1,
            'capacity' => 4,
            'meeting_point' => 'Station',
            'price' => 500,
            'status' => 'active',
            'is_available' => true,
            'image_urls' => [],
        ]);
        Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 1000,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        $this->deleteJson("/api/professional/tours/{$tour->id}")
            ->assertOk()
            ->assertJsonPath('data.status', 'inactive');

        $this->assertDatabaseHas('tours', [
            'id' => $tour->id,
            'status' => 'inactive',
            'is_available' => false,
        ]);
    }

    public function test_professional_delete_removes_tour_without_active_bookings(): void
    {
        [$user, $destination, $professional] = $this->professionalWithDestination();
        Sanctum::actingAs($user);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Unbooked Tour',
            'description' => 'No reservations yet.',
            'duration' => 1,
            'capacity' => 4,
            'meeting_point' => 'Station',
            'price' => 500,
            'image_urls' => [],
        ]);

        $this->deleteJson("/api/professional/tours/{$tour->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('tours', ['id' => $tour->id]);
    }

    private function professionalWithDestination(): array
    {
        $user = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $user->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
            'verification_status' => 'verified',
        ]);

        $destination = Destination::create([
            'name' => 'Chefchaouen',
            'description' => 'Mountain medina.',
            'region' => 'Tanger-Tetouan-Al Hoceima',
            'latitude' => 35.1688,
            'longitude' => -5.2636,
            'image_urls' => [],
        ]);

        return [$user, $destination, $professional];
    }

    public function test_unverified_professional_cannot_create_or_update_tours(): void
    {
        [$user, $destination, $professional] = $this->professionalWithDestination();
        $professional->update(['verification_status' => 'pending']);

        Sanctum::actingAs($user);

        $this->postJson('/api/professional/tours', [
            'destination_id' => $destination->id,
            'title' => 'Unverified Tour',
            'description' => 'This should not reach the admin queue.',
            'price' => 350,
            'duration_days' => 1,
            'capacity' => 8,
            'meeting_point' => 'Main square',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Professional verification is required before submitting tours.');

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Existing Tour',
            'description' => 'Existing listing.',
            'duration' => 1,
            'capacity' => 4,
            'meeting_point' => 'Station',
            'price' => 500,
            'status' => 'active',
            'is_available' => true,
            'image_urls' => [],
        ]);

        $this->putJson("/api/professional/tours/{$tour->id}", [
            'title' => 'Unverified Update',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Professional verification is required before editing tours.');

        $this->assertDatabaseHas('tours', [
            'id' => $tour->id,
            'title' => json_encode(['en' => 'Existing Tour'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'status' => 'active',
            'is_available' => true,
        ]);
    }

    public function test_rejected_professional_cannot_submit_tours_to_admin_queue(): void
    {
        [$user, $destination, $professional] = $this->professionalWithDestination();
        $professional->update(['verification_status' => 'rejected']);

        Sanctum::actingAs($user);

        $this->postJson('/api/professional/tours', [
            'destination_id' => $destination->id,
            'title' => 'Rejected Partner Tour',
            'description' => 'This should not reach the admin queue.',
            'price' => 350,
            'duration_days' => 1,
            'capacity' => 8,
            'meeting_point' => 'Main square',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Professional verification is required before submitting tours.');

        // The title is now a localized JSON field; assert the workspace contains no rejected partner tour.
        $this->assertFalse(Tour::query()->where('professional_id', $professional->id)
            ->where('title->en', 'Rejected Partner Tour')->exists());
    }
}
