<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Booking;
use App\Models\Destination;
use App\Models\ModerationLog;
use App\Models\Professional;
use App\Models\Review;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAuditLogTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_listing_moderation_creates_audit_log(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $destination = Destination::create([
            'name' => 'Ouarzazate',
            'description' => 'Gateway to desert cinema landscapes.',
            'region' => 'Draa-Tafilalet',
            'latitude' => 30.9335,
            'longitude' => -6.937,
            'image_urls' => [],
        ]);
        $activity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Studio Visit',
            'description' => 'A guided cinema studio visit.',
            'status' => 'pending',
            'image_urls' => [],
        ]);

        $this->postJson("/api/admin/listings/activity/{$activity->id}/approve")
            ->assertOk();

        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'listing_approval',
            'target_type' => Activity::class,
            'target_id' => $activity->id,
            'moderator_id' => $admin->id,
            'status' => 'approved',
        ]);
    }

    public function test_admin_verification_and_payment_actions_create_audit_logs(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $professional = Professional::factory()->create([
            'verification_status' => 'pending',
        ]);
        $booking = $this->createConfirmedUnpaidBooking();

        $this->postJson("/api/admin/professionals/{$professional->id}/approve")
            ->assertOk();
        $this->postJson("/api/admin/bookings/{$booking->id}/mark-paid")
            ->assertOk();

        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'professional_verification_approval',
            'target_type' => Professional::class,
            'target_id' => $professional->id,
            'moderator_id' => $admin->id,
            'status' => 'approved',
        ]);
        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'booking_payment_mark_paid',
            'target_type' => Booking::class,
            'target_id' => $booking->id,
            'moderator_id' => $admin->id,
            'status' => 'approved',
        ]);
    }

    public function test_admin_can_list_and_filter_audit_logs(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $target = Professional::factory()->create();
        ModerationLog::create([
            'action_type' => 'professional_verification_approval',
            'target_type' => Professional::class,
            'target_id' => $target->id,
            'moderator_id' => $admin->id,
            'status' => 'approved',
            'notes' => 'Approved professional verification',
        ]);
        ModerationLog::create([
            'action_type' => 'booking_payment_refund',
            'target_type' => Booking::class,
            'target_id' => '00000000-0000-0000-0000-000000000000',
            'moderator_id' => $admin->id,
            'status' => 'approved',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/audit-logs?action_type=professional_verification_approval')
            ->assertOk()
            ->assertJsonPath('data.0.action_type', 'professional_verification_approval')
            ->assertJsonPath('data.0.target.type', Professional::class)
            ->assertJsonPath('data.0.moderator.id', $admin->id)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_admin_dashboard_endpoints_survive_review_moderation_with_deleted_target(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $traveler = User::factory()->create(['role' => 'traveler']);
        $destination = Destination::create([
            'name' => 'Essaouira',
            'description' => 'Atlantic arts city with strong coastal culture.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5085,
            'longitude' => -9.7595,
            'image_urls' => [],
        ]);
        $review = Review::create([
            'user_id' => $traveler->id,
            'reviewable_type' => Destination::class,
            'reviewable_id' => $destination->id,
            'rating' => 4,
            'content' => 'Useful verified review that an admin can remove safely.',
        ]);

        Sanctum::actingAs($admin);

        $this->deleteJson("/api/admin/reviews/{$review->id}")
            ->assertNoContent();

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('reviews_count', 0);

        $this->getJson('/api/admin/audit-logs?per_page=20')
            ->assertOk()
            ->assertJsonPath('data.0.action_type', 'review_deleted')
            ->assertJsonPath('data.0.target.type', Review::class)
            ->assertJsonPath('data.0.target.id', $review->id);
    }

    public function test_non_admin_cannot_read_audit_logs(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));

        $this->getJson('/api/admin/audit-logs')->assertForbidden();
    }

    private function createConfirmedUnpaidBooking(): Booking
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $professional = Professional::factory()->create();
        $destination = Destination::create([
            'name' => 'Ifrane',
            'description' => 'Mountain air and cedar forests.',
            'region' => 'Fes-Meknes',
            'latitude' => 33.5333,
            'longitude' => -5.1167,
            'image_urls' => [],
        ]);
        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Cedar Day',
            'description' => 'A mountain nature walk.',
            'duration' => 1,
            'price' => 350,
            'capacity' => 8,
            'image_urls' => [],
        ]);

        return Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 700,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);
    }
}
