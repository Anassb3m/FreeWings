<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Booking;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\ModerationLog;
use App\Models\Professional;
use App\Models\Restaurant;
use App\Models\Review;
use App\Models\Room;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_create_review_with_comment_payload(): void
    {
        $user = User::factory()->create();
        $destination = Destination::create([
            'name' => 'Marrakech',
            'description' => 'A layered city full of gardens, markets, and architecture.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'image_urls' => [],
        ]);
        $hotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Verified Riad',
            'description' => 'A public hotel used to verify destination reviews.',
            'address' => 'Medina',
            'status' => 'active',
        ]);
        Booking::create([
            'user_id' => $user->id,
            'bookable_id' => $hotel->id,
            'bookable_type' => Hotel::class,
            'start_date' => now()->subDay(),
            'guests_count' => 2,
            'total_price' => 800,
            'status' => Booking::STATUS_CONFIRMED,
        ]);

        Sanctum::actingAs($user);

        $response = $this->postJson('/api/user/reviews', [
            'comment' => 'A genuinely memorable destination with excellent local experiences.',
            'rating' => 5,
            'reviewable_type' => Destination::class,
            'reviewable_id' => $destination->id,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.comment', 'A genuinely memorable destination with excellent local experiences.')
            ->assertJsonPath('data.user_id', $user->id)
            ->assertJsonPath('data.reviewable.id', $destination->id)
            ->assertJsonPath('data.reviewable.name', 'Marrakech')
            ->assertJsonMissingPath('data.reviewable.latitude')
            ->assertJsonMissingPath('data.reviewable.longitude');

        $this->assertDatabaseHas('reviews', [
            'user_id' => $user->id,
            'reviewable_id' => $destination->id,
            'reviewable_type' => Destination::class,
            'content' => 'A genuinely memorable destination with excellent local experiences.',
        ]);
    }

    public function test_user_cannot_review_same_item_twice(): void
    {
        $user = User::factory()->create();
        $destination = Destination::create([
            'name' => 'Chefchaouen',
            'description' => 'Blue streets and mountain air.',
            'region' => 'Tanger-Tetouan-Al Hoceima',
            'latitude' => 35.1688,
            'longitude' => -5.2636,
            'image_urls' => [],
        ]);
        $hotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Verified Blue Riad',
            'description' => 'A public hotel used to verify destination reviews.',
            'address' => 'Medina',
            'status' => 'active',
        ]);
        Booking::create([
            'user_id' => $user->id,
            'bookable_id' => $hotel->id,
            'bookable_type' => Hotel::class,
            'start_date' => now()->subDay(),
            'guests_count' => 2,
            'total_price' => 800,
            'status' => Booking::STATUS_CONFIRMED,
        ]);

        Review::create([
            'user_id' => $user->id,
            'reviewable_id' => $destination->id,
            'reviewable_type' => Destination::class,
            'rating' => 4,
            'content' => 'Beautiful place with a calm old town atmosphere.',
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/user/reviews', [
            'comment' => 'Trying to add a duplicate review should fail.',
            'rating' => 5,
            'reviewable_type' => Destination::class,
            'reviewable_id' => $destination->id,
        ])->assertStatus(409);
    }

    public function test_review_target_must_exist(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/user/reviews', [
            'comment' => 'This review points at a destination that does not exist.',
            'rating' => 4,
            'reviewable_type' => Destination::class,
            'reviewable_id' => '00000000-0000-0000-0000-000000000000',
        ])
            ->assertNotFound()
            ->assertJsonPath('message', 'Review target not found.');
    }

    public function test_user_must_have_verified_started_booking_to_review_public_inventory(): void
    {
        $user = User::factory()->create();
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Verified Review Guides',
            'professional_type' => 'guide',
        ]);
        $destination = Destination::create([
            'name' => 'Verified Review Valley',
            'description' => 'A fixture for verified review rules.',
            'region' => 'High Atlas',
            'latitude' => 31.059,
            'longitude' => -7.916,
            'image_urls' => [],
        ]);
        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Verified Review Trek',
            'description' => 'A public tour for verified review rules.',
            'duration' => 1,
            'price' => 250,
            'status' => 'active',
            'is_available' => true,
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/user/reviews', [
            'comment' => 'This public listing has not actually been experienced by the traveler.',
            'rating' => 4,
            'reviewable_type' => Tour::class,
            'reviewable_id' => $tour->id,
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Only verified guests can review this item.');

        $futureBooking = Booking::create([
            'user_id' => $user->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 1,
            'total_price' => 250,
            'status' => Booking::STATUS_CONFIRMED,
        ]);

        $this->postJson('/api/user/reviews', [
            'comment' => 'This confirmed booking is still in the future, so it should not count.',
            'rating' => 4,
            'reviewable_type' => Tour::class,
            'reviewable_id' => $tour->id,
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Only verified guests can review this item.');

        $futureBooking->update(['start_date' => now()->subDay()]);

        $this->postJson('/api/user/reviews', [
            'comment' => 'This review is backed by a confirmed trip that already started.',
            'rating' => 5,
            'reviewable_type' => Tour::class,
            'reviewable_id' => $tour->id,
        ])
            ->assertCreated()
            ->assertJsonPath('data.reviewable.title', 'Verified Review Trek');
    }

    public function test_room_booking_verifies_hotel_and_destination_reviews(): void
    {
        $user = User::factory()->create();
        $destination = Destination::create([
            'name' => 'Room Verified Essaouira',
            'description' => 'A destination verified through room bookings.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5085,
            'longitude' => -9.7595,
            'image_urls' => [],
        ]);
        $hotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Room Verified Riad',
            'description' => 'A public hotel with a booked room.',
            'address' => 'Medina',
            'status' => 'active',
        ]);
        $room = Room::create([
            'hotel_id' => $hotel->id,
            'name' => 'Courtyard Suite',
            'description' => 'A room used to verify hotel and destination reviews.',
            'price' => 700,
            'capacity' => 2,
            'amenities' => ['wifi'],
        ]);
        Booking::create([
            'user_id' => $user->id,
            'bookable_id' => $room->id,
            'bookable_type' => Room::class,
            'start_date' => now()->subDay(),
            'end_date' => now()->toDateString(),
            'guests_count' => 2,
            'total_price' => 700,
            'status' => Booking::STATUS_COMPLETED,
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/user/reviews', [
            'comment' => 'The hotel review is backed by a completed room stay.',
            'rating' => 5,
            'reviewable_type' => Hotel::class,
            'reviewable_id' => $hotel->id,
        ])
            ->assertCreated()
            ->assertJsonPath('data.reviewable.name', 'Room Verified Riad');

        $this->postJson('/api/user/reviews', [
            'comment' => 'The destination review is also backed by that room stay.',
            'rating' => 5,
            'reviewable_type' => Destination::class,
            'reviewable_id' => $destination->id,
        ])
            ->assertCreated()
            ->assertJsonPath('data.reviewable.name', 'Room Verified Essaouira');
    }

    public function test_user_cannot_review_hidden_or_unavailable_inventory(): void
    {
        $user = User::factory()->create();
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Hidden Review Guides',
            'professional_type' => 'guide',
        ]);
        $destination = Destination::create([
            'name' => 'Hidden Review Coast',
            'description' => 'A fixture for moderated review targets.',
            'region' => 'Souss-Massa',
            'latitude' => 30.4278,
            'longitude' => -9.5981,
            'image_urls' => [],
        ]);

        $hiddenHotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Pending Review Riad',
            'description' => 'Not public.',
            'address' => 'Medina',
            'status' => 'pending',
        ]);
        $hiddenActivity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Inactive Review Workshop',
            'description' => 'Paused.',
            'status' => 'inactive',
        ]);
        $pendingTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Pending Review Tour',
            'description' => 'Not approved.',
            'duration' => 1,
            'price' => 200,
            'status' => 'pending',
            'is_available' => true,
        ]);
        $unavailableTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Unavailable Review Tour',
            'description' => 'Paused.',
            'duration' => 1,
            'price' => 200,
            'status' => 'active',
            'is_available' => false,
        ]);
        $hiddenRestaurant = Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Rejected Review Table',
            'description' => 'Not public.',
            'location' => 'Port',
            'price_range' => '$$',
            'cuisine_type' => 'Seafood',
            'opening_hours' => '12:00',
            'status' => 'rejected',
        ]);

        Sanctum::actingAs($user);

        foreach ([
            [Hotel::class, $hiddenHotel->id],
            [Activity::class, $hiddenActivity->id],
            [Tour::class, $pendingTour->id],
            [Tour::class, $unavailableTour->id],
            [Restaurant::class, $hiddenRestaurant->id],
        ] as [$type, $id]) {
            $this->postJson('/api/user/reviews', [
                'comment' => 'This review should not be accepted for hidden inventory.',
                'rating' => 4,
                'reviewable_type' => $type,
                'reviewable_id' => $id,
            ])
                ->assertNotFound()
                ->assertJsonPath('message', 'Review target not found.');
        }

        $this->assertSame(0, Review::count());
    }

    public function test_user_can_update_own_review_but_not_someone_elses_review(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $destination = Destination::create([
            'name' => 'Rabat',
            'description' => 'A capital city by the Atlantic.',
            'region' => 'Rabat-Sale-Kenitra',
            'latitude' => 34.0209,
            'longitude' => -6.8416,
            'image_urls' => [],
        ]);

        $review = Review::create([
            'user_id' => $owner->id,
            'reviewable_id' => $destination->id,
            'reviewable_type' => Destination::class,
            'rating' => 4,
            'content' => 'Thoughtful experience with helpful local guidance.',
        ]);

        Sanctum::actingAs($otherUser);

        $this->putJson("/api/user/reviews/{$review->id}", [
            'comment' => 'Trying to overwrite a review that belongs to someone else.',
        ])->assertForbidden();

        $this->deleteJson("/api/user/reviews/{$review->id}")->assertForbidden();

        Sanctum::actingAs($owner);

        $this->putJson("/api/user/reviews/{$review->id}", [
            'comment' => 'Updated review with more specific and helpful details.',
            'rating' => 5,
        ])
            ->assertOk()
            ->assertJsonPath('data.comment', 'Updated review with more specific and helpful details.')
            ->assertJsonPath('data.rating', 5);

        $this->deleteJson("/api/user/reviews/{$review->id}")->assertNoContent();
    }

    public function test_admin_can_delete_any_review(): void
    {
        $owner = User::factory()->create();
        $admin = User::factory()->create(['role' => 'admin']);
        $destination = Destination::create([
            'name' => 'Tangier',
            'description' => 'Coastal gateway city.',
            'region' => 'Tanger-Tetouan-Al Hoceima',
            'latitude' => 35.7595,
            'longitude' => -5.834,
            'image_urls' => [],
        ]);

        $review = Review::create([
            'user_id' => $owner->id,
            'reviewable_id' => $destination->id,
            'reviewable_type' => Destination::class,
            'rating' => 3,
            'content' => 'Useful experience with room for improvement.',
        ]);

        Sanctum::actingAs($admin);

        $this->deleteJson("/api/admin/reviews/{$review->id}")->assertNoContent();

        $this->assertDatabaseMissing('reviews', ['id' => $review->id]);
        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'review_deleted',
            'target_type' => Review::class,
            'target_id' => $review->id,
            'moderator_id' => $admin->id,
            'status' => 'removed',
        ]);
    }

    public function test_admin_can_list_and_filter_reviews(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $reviewer = User::factory()->create(['name' => 'Review Specialist']);
        $destination = Destination::create([
            'name' => 'Essaouira',
            'description' => 'Atlantic medina with wind and music.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5085,
            'longitude' => -9.7595,
            'image_urls' => [],
        ]);
        $hotel = Hotel::create([
            'name' => 'Riad Atlas',
            'destination_id' => $destination->id,
            'description' => 'Quiet stay with a rooftop.',
            'address' => 'Old Medina',
            'price' => 900,
            'stars' => 4,
            'amenities' => [],
            'image_urls' => [],
        ]);

        Review::create([
            'user_id' => $reviewer->id,
            'reviewable_id' => $destination->id,
            'reviewable_type' => Destination::class,
            'rating' => 5,
            'content' => 'Excellent cultural context and a very careful guide.',
        ]);
        Review::create([
            'user_id' => $reviewer->id,
            'reviewable_id' => $hotel->id,
            'reviewable_type' => Hotel::class,
            'rating' => 2,
            'content' => 'The room needed more careful preparation.',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/reviews?type=destination&rating=4&search=cultural&per_page=10')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.reviewable_type', Destination::class)
            ->assertJsonPath('data.0.user_name', 'Review Specialist');

        $this->getJson('/api/admin/reviews?type=unknown')
            ->assertStatus(422);

        $this->assertSame(0, ModerationLog::count());
    }
}
