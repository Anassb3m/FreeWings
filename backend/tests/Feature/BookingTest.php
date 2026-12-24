<?php

namespace Tests\Feature;

use App\Mail\BookingConfirmation;
use App\Mail\BookingStatusUpdated;
use App\Models\Activity;
use App\Models\Booking;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Professional;
use App\Models\Restaurant;
use App\Models\Room;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_create_booking_and_confirmation_email_is_queued(): void
    {
        Mail::fake();

        $traveler = User::factory()->create(['role' => 'traveler']);
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
        ]);

        $destination = Destination::create([
            'name' => 'Marrakech',
            'description' => 'A layered city full of gardens, markets, and architecture.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'image_urls' => [],
        ]);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Medina Walk',
            'description' => 'A guided walk through the old medina.',
            'duration' => 1,
            'price' => 250,
            'image_urls' => [],
        ]);

        Sanctum::actingAs($traveler);

        $response = $this->postJson('/api/user/bookings', [
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay()->toDateString(),
            'guests_count' => 2,
            'total_price' => 1,
            'status' => 'confirmed',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', Booking::STATUS_CONFIRMED)
            ->assertJsonPath('data.payment_status', 'unpaid')
            ->assertJsonPath('data.bookable.id', $tour->id)
            ->assertJsonPath('data.total_price', 500)
            ->assertJsonPath('data.meta.pricing.unit_price', 250)
            ->assertJsonPath('data.meta.pricing.pricing_model', 'per_guest')
            ->assertJsonPath('data.next_action', 'pay_with_cmi')
            ->assertJsonPath('data.meta.lifecycle_events.0.event', 'auto_confirmed');

        $this->assertDatabaseHas('bookings', [
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'total_price' => 500,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => 'unpaid',
        ]);

        Mail::assertQueued(BookingConfirmation::class, function (BookingConfirmation $mail) {
            return $mail->envelope()->subject === "Your FreeWings Booking #{$mail->booking->id} Was Received";
        });
    }

    public function test_booking_requires_existing_bookable_resource(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));

        $this->postJson('/api/user/bookings', [
            'bookable_id' => '00000000-0000-0000-0000-000000000000',
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay()->toDateString(),
            'guests_count' => 2,
            'total_price' => 500,
        ])->assertNotFound();
    }

    public function test_user_cannot_book_hidden_or_unavailable_inventory(): void
    {
        Mail::fake();

        $traveler = User::factory()->create(['role' => 'traveler']);
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Hidden Inventory Guides',
            'professional_type' => 'guide',
        ]);
        $destination = Destination::create([
            'name' => 'Hidden Coast',
            'description' => 'Moderated inventory fixture.',
            'region' => 'Souss-Massa',
            'latitude' => 30.4278,
            'longitude' => -9.5981,
            'image_urls' => [],
        ]);

        $pendingTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Pending Tour',
            'description' => 'Not approved.',
            'duration' => 1,
            'price' => 250,
            'status' => 'pending',
            'is_available' => true,
        ]);
        $pausedTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Paused Tour',
            'description' => 'Approved but paused.',
            'duration' => 1,
            'price' => 250,
            'status' => 'active',
            'is_available' => false,
        ]);
        $inactiveActivity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Inactive Workshop',
            'description' => 'Paused.',
            'status' => 'inactive',
            'price' => 100,
        ]);
        $pendingHotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Pending Riad',
            'description' => 'Not approved.',
            'address' => 'Medina',
            'price' => 700,
            'status' => 'pending',
        ]);
        $roomInPendingHotel = Room::create([
            'hotel_id' => $pendingHotel->id,
            'name' => 'Hidden Suite',
            'description' => 'A room in hidden inventory.',
            'price' => 500,
            'capacity' => 2,
            'amenities' => [],
        ]);
        $rejectedRestaurant = Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Rejected Table',
            'description' => 'Not approved.',
            'location' => 'Port',
            'price_range' => '$$',
            'cuisine_type' => 'Seafood',
            'opening_hours' => '12:00',
            'status' => 'rejected',
        ]);

        Sanctum::actingAs($traveler);

        foreach ([
            [Tour::class, $pendingTour->id],
            [Tour::class, $pausedTour->id],
            [Activity::class, $inactiveActivity->id],
            [Hotel::class, $pendingHotel->id],
            [Room::class, $roomInPendingHotel->id],
            [Restaurant::class, $rejectedRestaurant->id],
        ] as [$type, $id]) {
            $this->postJson('/api/user/bookings', [
                'bookable_id' => $id,
                'bookable_type' => $type,
                'start_date' => now()->addDay()->toDateString(),
                'end_date' => $type === Room::class ? now()->addDays(2)->toDateString() : null,
                'guests_count' => 1,
            ])->assertNotFound();
        }

        Mail::assertNothingQueued();
    }

    public function test_hotel_booking_total_is_calculated_from_nights(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $destination = Destination::create([
            'name' => 'Agadir',
            'description' => 'Atlantic coast.',
            'region' => 'Souss-Massa',
            'latitude' => 30.4278,
            'longitude' => -9.5981,
            'image_urls' => [],
        ]);
        $hotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Ocean Riad',
            'description' => 'Seaside stay.',
            'address' => 'Beachfront',
            'price' => 800,
            'image_urls' => [],
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $hotel->id,
            'bookable_type' => Hotel::class,
            'start_date' => now()->addDay()->toDateString(),
            'end_date' => now()->addDays(4)->toDateString(),
            'guests_count' => 2,
            'total_price' => 5,
        ])
            ->assertCreated()
            ->assertJsonPath('data.total_price', 2400)
            ->assertJsonPath('data.payment_status', 'unpaid')
            ->assertJsonPath('data.meta.pricing.nights', 3)
            ->assertJsonPath('data.meta.pricing.pricing_model', 'per_night');
    }

    public function test_duplicate_booking_detection_uses_overlapping_date_ranges(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $destination = Destination::create([
            'name' => 'Tangier',
            'description' => 'Northern gateway.',
            'region' => 'Tanger-Tetouan-Al Hoceima',
            'latitude' => 35.7595,
            'longitude' => -5.834,
            'image_urls' => [],
        ]);
        $hotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Kasbah Stay',
            'description' => 'Historic hotel.',
            'address' => 'Kasbah',
            'price' => 600,
            'status' => 'active',
            'image_urls' => [],
        ]);

        Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $hotel->id,
            'bookable_type' => Hotel::class,
            'start_date' => now()->addDays(5)->toDateString(),
            'end_date' => now()->addDays(8)->toDateString(),
            'guests_count' => 2,
            'total_price' => 1800,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $hotel->id,
            'bookable_type' => Hotel::class,
            'start_date' => now()->addDays(7)->toDateString(),
            'end_date' => now()->addDays(9)->toDateString(),
            'guests_count' => 1,
        ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'You already have an active booking for this item on this date.');

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $hotel->id,
            'bookable_type' => Hotel::class,
            'start_date' => now()->addDays(8)->toDateString(),
            'end_date' => now()->addDays(9)->toDateString(),
            'guests_count' => 1,
        ])
            ->assertCreated()
            ->assertJsonPath('data.total_price', 600);
    }

    public function test_restaurant_table_reservation_creates_zero_deposit_booking(): void
    {
        Mail::fake();

        $traveler = User::factory()->create(['role' => 'traveler']);
        $destination = Destination::create([
            'name' => 'Casablanca',
            'description' => 'Atlantic dining capital.',
            'region' => 'Casablanca-Settat',
            'latitude' => 33.5731,
            'longitude' => -7.5898,
            'image_urls' => [],
        ]);
        $restaurant = Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Harbor Table',
            'description' => 'Seafood tasting room by the water.',
            'location' => 'Corniche',
            'price_range' => '$$$',
            'cuisine_type' => 'Moroccan Seafood',
            'opening_hours' => '12:00-23:00',
            'image_urls' => [],
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $restaurant->id,
            'bookable_type' => Restaurant::class,
            'start_date' => now()->addDay()->toDateString(),
            'guests_count' => 4,
        ])
            ->assertCreated()
            ->assertJsonPath('data.bookable.id', $restaurant->id)
            ->assertJsonPath('data.bookable.name', 'Harbor Table')
            ->assertJsonPath('data.total_price', 0)
            ->assertJsonPath('data.status', Booking::STATUS_CONFIRMED)
            ->assertJsonPath('data.payment_status', Booking::PAYMENT_UNPAID)
            ->assertJsonPath('data.meta.pricing.guests_count', 4)
            ->assertJsonPath('data.meta.pricing.pricing_model', 'table_request')
            ->assertJsonPath('data.next_action', 'no_payment_required');

        Mail::assertQueued(BookingConfirmation::class);
    }

    public function test_professional_can_only_moderate_bookings_for_owned_tours(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
        ]);

        $destination = Destination::create([
            'name' => 'Fes',
            'description' => 'A historic city with a deep craft tradition.',
            'region' => 'Fes-Meknes',
            'latitude' => 34.0181,
            'longitude' => -5.0078,
            'image_urls' => [],
        ]);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Artisan Souk Walk',
            'description' => 'A guided craft route.',
            'duration' => 1,
            'price' => 300,
            'image_urls' => [],
        ]);

        $hotel = Hotel::create([
            'id' => $tour->id,
            'destination_id' => $destination->id,
            'name' => 'Medina Riad',
            'description' => 'Traditional stay.',
            'address' => 'Medina',
            'image_urls' => [],
        ]);

        $tourBooking = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 600,
            'status' => 'pending',
        ]);

        $hotelBookingWithMatchingId = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $hotel->id,
            'bookable_type' => Hotel::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 800,
            'status' => 'pending',
        ]);

        Sanctum::actingAs($professionalUser);

        $this->postJson("/api/professional/bookings/{$tourBooking->id}/confirm")
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.bookable.id', $tour->id)
            ->assertJsonPath('data.user.id', $traveler->id);

        $this->postJson("/api/professional/bookings/{$hotelBookingWithMatchingId->id}/confirm")
            ->assertForbidden();

        $this->assertDatabaseHas('bookings', [
            'id' => $hotelBookingWithMatchingId->id,
            'status' => 'pending',
        ]);
    }

    public function test_booking_lists_and_show_use_resource_shape(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
        ]);

        $destination = Destination::create([
            'name' => 'Rabat',
            'description' => 'Capital city by the Atlantic.',
            'region' => 'Rabat-Sale-Kenitra',
            'latitude' => 34.0209,
            'longitude' => -6.8416,
            'image_urls' => [],
        ]);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Kasbah Discovery',
            'description' => 'A guided route through Oudayas.',
            'duration' => 1,
            'price' => 300,
            'image_urls' => ['https://example.com/kasbah.jpg'],
        ]);

        $booking = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 3,
            'total_price' => 900,
            'status' => 'pending',
        ]);

        Sanctum::actingAs($traveler);

        $this->getJson('/api/user/bookings')
            ->assertOk()
            ->assertJsonPath('data.0.id', $booking->id)
            ->assertJsonPath('data.0.bookable.title', 'Kasbah Discovery')
            ->assertJsonPath('data.0.next_action', 'await_partner_confirmation')
            ->assertJsonPath('data.0.next_action_label', 'Checking live availability')
            ->assertJsonPath('data.0.traveler_timeline.1.status', 'current')
            ->assertJsonPath('data.0.total_price', 900);

        $this->getJson("/api/user/bookings/{$booking->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $booking->id)
            ->assertJsonPath('data.next_action', 'await_partner_confirmation')
            ->assertJsonPath('data.bookable.image_url', 'https://example.com/kasbah.jpg');
    }

    public function test_user_cannot_duplicate_active_booking_for_same_item_and_date(): void
    {
        [$traveler, $tour] = $this->bookingFixture(capacity: 8);
        $startDate = now()->addDay()->toDateString();

        Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => $startDate,
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_CONFIRMED,
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => $startDate,
            'guests_count' => 1,
            'total_price' => 250,
        ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'You already have an active booking for this item on this date.');
    }

    public function test_tour_booking_respects_capacity_for_active_bookings(): void
    {
        [$traveler, $tour] = $this->bookingFixture(capacity: 3);
        $otherTraveler = User::factory()->create(['role' => 'traveler']);
        $startDate = now()->addDay()->toDateString();

        Booking::create([
            'user_id' => $otherTraveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => $startDate,
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_PENDING,
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => $startDate,
            'guests_count' => 2,
            'total_price' => 500,
        ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Not enough availability for the requested guest count.');
    }

    public function test_booking_capacity_is_listing_specific_across_travelers(): void
    {
        Mail::fake();

        [$firstTraveler, $firstTour] = $this->bookingFixture(capacity: 1);
        [$secondTraveler, $otherTour] = $this->bookingFixture(capacity: 1);
        $payload = [
            'bookable_id' => $firstTour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay()->toDateString(),
            'guests_count' => 1,
        ];

        Sanctum::actingAs($firstTraveler);
        $this->postJson('/api/user/bookings', $payload)->assertCreated();

        Sanctum::actingAs($secondTraveler);
        $this->postJson('/api/user/bookings', $payload)->assertConflict();

        $payload['bookable_id'] = $otherTour->id;
        $this->postJson('/api/user/bookings', $payload)->assertCreated();
        $this->assertSame(1, Booking::active()->where('bookable_id', $firstTour->id)->count());
        $this->assertSame(1, Booking::active()->where('bookable_id', $otherTour->id)->count());
    }

    public function test_public_availability_quote_uses_booking_capacity_and_pricing_rules(): void
    {
        [$traveler, $tour] = $this->bookingFixture(capacity: 3);
        $startDate = now()->addDays(2)->toDateString();

        Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => $startDate,
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        $availableQuery = http_build_query([
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDays(3)->toDateString(),
            'guests_count' => 2,
        ]);

        $this->getJson("/api/booking-availability?{$availableQuery}")
            ->assertOk()
            ->assertJsonPath('available', true)
            ->assertJsonPath('total_price', 500)
            ->assertJsonPath('pricing.pricing_model', 'per_guest')
            ->assertJsonPath('capacity.capacity', 3)
            ->assertJsonPath('capacity.remaining_guests', 3);

        $unavailableQuery = http_build_query([
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => $startDate,
            'guests_count' => 2,
        ]);

        $this->getJson("/api/booking-availability?{$unavailableQuery}")
            ->assertOk()
            ->assertJsonPath('available', false)
            ->assertJsonPath('reason', 'Not enough availability for the requested guest count.')
            ->assertJsonPath('capacity.reserved_guests', 2)
            ->assertJsonPath('capacity.remaining_guests', 1);

        $tour->update(['status' => 'pending', 'is_available' => false]);

        $this->getJson("/api/booking-availability?{$availableQuery}")
            ->assertNotFound();
    }

    public function test_activity_booking_uses_per_guest_pricing_and_capacity(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $otherTraveler = User::factory()->create(['role' => 'traveler']);
        $destination = Destination::create([
            'name' => 'Marrakech',
            'description' => 'A layered city full of gardens, markets, and architecture.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'image_urls' => [],
        ]);
        $activity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Cooking Lab',
            'description' => 'Cook seasonal Moroccan dishes with a local host.',
            'category' => 'Culinary',
            'duration_minutes' => 180,
            'price' => 450,
            'capacity' => 3,
            'image_urls' => [],
        ]);
        $startDate = now()->addDays(4)->toDateString();

        Booking::create([
            'user_id' => $otherTraveler->id,
            'bookable_id' => $activity->id,
            'bookable_type' => Activity::class,
            'start_date' => $startDate,
            'guests_count' => 2,
            'total_price' => 900,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $activity->id,
            'bookable_type' => Activity::class,
            'start_date' => $startDate,
            'guests_count' => 2,
        ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Not enough availability for the requested guest count.');

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $activity->id,
            'bookable_type' => Activity::class,
            'start_date' => now()->addDays(5)->toDateString(),
            'guests_count' => 2,
        ])
            ->assertCreated()
            ->assertJsonPath('data.bookable.id', $activity->id)
            ->assertJsonPath('data.total_price', 900)
            ->assertJsonPath('data.meta.pricing.pricing_model', 'per_guest');
    }

    public function test_room_availability_quote_respects_exclusive_date_ranges(): void
    {
        [$traveler, $room] = $this->roomBookingFixture(capacity: 2);

        Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $room->id,
            'bookable_type' => Room::class,
            'start_date' => now()->addDays(5)->toDateString(),
            'end_date' => now()->addDays(7)->toDateString(),
            'guests_count' => 2,
            'total_price' => 1200,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        $overlapQuery = http_build_query([
            'bookable_id' => $room->id,
            'bookable_type' => Room::class,
            'start_date' => now()->addDays(6)->toDateString(),
            'end_date' => now()->addDays(8)->toDateString(),
            'guests_count' => 1,
        ]);

        $this->getJson("/api/booking-availability?{$overlapQuery}")
            ->assertOk()
            ->assertJsonPath('available', false)
            ->assertJsonPath('capacity.model', 'exclusive_room')
            ->assertJsonPath('capacity.remaining_guests', 0);

        $checkoutBoundaryQuery = http_build_query([
            'bookable_id' => $room->id,
            'bookable_type' => Room::class,
            'start_date' => now()->addDays(7)->toDateString(),
            'end_date' => now()->addDays(8)->toDateString(),
            'guests_count' => 1,
        ]);

        $this->getJson("/api/booking-availability?{$checkoutBoundaryQuery}")
            ->assertOk()
            ->assertJsonPath('available', true)
            ->assertJsonPath('total_price', 600)
            ->assertJsonPath('capacity.remaining_guests', 2);
    }

    public function test_room_booking_rejects_guest_count_above_room_capacity(): void
    {
        [$traveler, $room] = $this->roomBookingFixture(capacity: 2);

        Sanctum::actingAs($traveler);

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $room->id,
            'bookable_type' => Room::class,
            'start_date' => now()->addDays(3)->toDateString(),
            'end_date' => now()->addDays(5)->toDateString(),
            'guests_count' => 3,
        ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Not enough availability for the requested guest count.');
    }

    public function test_room_booking_rejects_overlapping_active_date_ranges(): void
    {
        [$traveler, $room] = $this->roomBookingFixture(capacity: 2);
        $otherTraveler = User::factory()->create(['role' => 'traveler']);

        Booking::create([
            'user_id' => $otherTraveler->id,
            'bookable_id' => $room->id,
            'bookable_type' => Room::class,
            'start_date' => now()->addDays(5)->toDateString(),
            'end_date' => now()->addDays(8)->toDateString(),
            'guests_count' => 2,
            'total_price' => 1800,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $room->id,
            'bookable_type' => Room::class,
            'start_date' => now()->addDays(7)->toDateString(),
            'end_date' => now()->addDays(9)->toDateString(),
            'guests_count' => 1,
        ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Not enough availability for the requested guest count.');

        $this->postJson('/api/user/bookings', [
            'bookable_id' => $room->id,
            'bookable_type' => Room::class,
            'start_date' => now()->addDays(8)->toDateString(),
            'end_date' => now()->addDays(10)->toDateString(),
            'guests_count' => 1,
        ])
            ->assertCreated()
            ->assertJsonPath('data.total_price', 1200)
            ->assertJsonPath('data.meta.pricing.nights', 2);
    }

    public function test_only_pending_bookings_can_be_confirmed_or_rejected(): void
    {
        [$traveler, $tour, $professionalUser] = $this->bookingFixture(capacity: 6);

        $booking = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_CANCELLED,
        ]);

        Sanctum::actingAs($professionalUser);

        $this->postJson("/api/professional/bookings/{$booking->id}/confirm")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Only pending bookings can be confirmed.');

        $this->postJson("/api/professional/bookings/{$booking->id}/reject")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Only pending bookings can be rejected.');
    }

    public function test_booking_confirmation_rechecks_listing_availability_and_capacity(): void
    {
        [$traveler, $tour, $professionalUser] = $this->bookingFixture(capacity: 3);

        $otherTraveler = User::factory()->create(['role' => 'traveler']);
        Booking::create([
            'user_id' => $otherTraveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDays(3)->toDateString(),
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        $overCapacity = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDays(3)->toDateString(),
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_PENDING,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        $unavailable = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDays(5)->toDateString(),
            'guests_count' => 1,
            'total_price' => 250,
            'status' => Booking::STATUS_PENDING,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        Sanctum::actingAs($professionalUser);

        $this->postJson("/api/professional/bookings/{$overCapacity->id}/confirm")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Not enough availability for the requested guest count.');

        $tour->update(['status' => 'pending', 'is_available' => false]);

        $this->postJson("/api/professional/bookings/{$unavailable->id}/confirm")
            ->assertStatus(409)
            ->assertJsonPath('message', 'This listing is no longer available for confirmation.');

        $this->assertSame(Booking::STATUS_PENDING, $overCapacity->fresh()->status);
        $this->assertSame(Booking::STATUS_PENDING, $unavailable->fresh()->status);
    }

    public function test_status_change_emails_are_queued_when_booking_is_confirmed_or_rejected(): void
    {
        Mail::fake();

        [$traveler, $tour, $professionalUser] = $this->bookingFixture(capacity: 6);

        $toConfirm = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_PENDING,
        ]);
        $toReject = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDays(2),
            'guests_count' => 1,
            'total_price' => 250,
            'status' => Booking::STATUS_PENDING,
        ]);

        Sanctum::actingAs($professionalUser);

        $this->postJson("/api/professional/bookings/{$toConfirm->id}/confirm")
            ->assertOk()
            ->assertJsonPath('data.status', Booking::STATUS_CONFIRMED);

        $this->postJson("/api/professional/bookings/{$toReject->id}/reject")
            ->assertOk()
            ->assertJsonPath('data.status', Booking::STATUS_REJECTED);

        Mail::assertQueued(BookingStatusUpdated::class, function (BookingStatusUpdated $mail) use ($toConfirm, $traveler) {
            return $mail->booking->id === $toConfirm->id
                && $mail->booking->status === Booking::STATUS_CONFIRMED
                && $mail->hasTo($traveler->email);
        });
        Mail::assertQueued(BookingStatusUpdated::class, function (BookingStatusUpdated $mail) use ($toReject, $traveler) {
            return $mail->booking->id === $toReject->id
                && $mail->booking->status === Booking::STATUS_REJECTED
                && $mail->hasTo($traveler->email);
        });
    }

    public function test_user_cannot_cancel_final_or_past_booking(): void
    {
        [$traveler, $tour] = $this->bookingFixture(capacity: 6);

        $completed = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_COMPLETED,
        ]);

        $past = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->subDay(),
            'guests_count' => 1,
            'total_price' => 250,
            'status' => Booking::STATUS_CONFIRMED,
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson("/api/user/bookings/{$completed->id}/cancel")
            ->assertStatus(409)
            ->assertJsonPath('message', 'This booking can no longer be cancelled.');

        $this->postJson("/api/user/bookings/{$past->id}/cancel")
            ->assertStatus(409)
            ->assertJsonPath('message', 'This booking can no longer be cancelled.');
    }

    public function test_user_can_cancel_unpaid_future_booking_with_audit_metadata(): void
    {
        Mail::fake();

        [$traveler, $tour] = $this->bookingFixture(capacity: 6);

        $booking = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson("/api/user/bookings/{$booking->id}/cancel", [
            'reason' => 'Plans changed.',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', Booking::STATUS_CANCELLED)
            ->assertJsonPath('data.meta.lifecycle_events.0.event', 'cancelled')
            ->assertJsonPath('data.meta.lifecycle_events.0.reason', 'Plans changed.');

        $booking->refresh();

        $this->assertNotNull($booking->cancelled_at);

        Mail::assertQueued(BookingStatusUpdated::class, function (BookingStatusUpdated $mail) use ($booking, $traveler) {
            return $mail->booking->id === $booking->id
                && $mail->booking->status === Booking::STATUS_CANCELLED
                && $mail->hasTo($traveler->email);
        });
    }

    public function test_user_can_cancel_paid_future_booking_into_refund_pending_reconciliation(): void
    {
        [$traveler, $tour] = $this->bookingFixture(capacity: 6);

        $booking = Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'paid_at' => now(),
        ]);

        Sanctum::actingAs($traveler);

        $this->postJson("/api/user/bookings/{$booking->id}/cancel", [
            'reason' => 'Travel dates changed.',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', Booking::STATUS_CANCELLED)
            ->assertJsonPath('data.payment_status', Booking::PAYMENT_PAID)
            ->assertJsonPath('data.payment_gateway_status', 'refund_pending')
            ->assertJsonPath('data.next_action', 'refund_pending')
            ->assertJsonPath('data.meta.lifecycle_events.0.event', 'cancelled_refund_pending')
            ->assertJsonPath('notice', 'Your cancellation has been registered. A refund will be processed by the FreeWings team.');

        $booking->refresh();

        $this->assertSame(Booking::STATUS_CANCELLED, $booking->status);
        $this->assertSame(Booking::PAYMENT_PAID, $booking->payment_status);
        $this->assertSame('refund_pending', $booking->payment_gateway_status);
        $this->assertNotNull($booking->cancelled_at);
    }

    private function bookingFixture(int $capacity): array
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
        ]);

        $destination = Destination::create([
            'name' => 'Meknes',
            'description' => 'Imperial city.',
            'region' => 'Fes-Meknes',
            'latitude' => 33.8935,
            'longitude' => -5.5473,
            'image_urls' => [],
        ]);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Imperial Meknes',
            'description' => 'Guided cultural tour.',
            'duration' => 1,
            'capacity' => $capacity,
            'price' => 250,
            'image_urls' => [],
        ]);

        return [$traveler, $tour, $professionalUser];
    }

    private function roomBookingFixture(int $capacity): array
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $destination = Destination::create([
            'name' => 'Essaouira',
            'description' => 'Coastal town.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5085,
            'longitude' => -9.7595,
            'image_urls' => [],
        ]);

        $hotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Harbor Riad',
            'description' => 'Calm rooms near the port.',
            'address' => 'Medina',
            'price' => 900,
            'image_urls' => [],
        ]);

        $room = Room::create([
            'hotel_id' => $hotel->id,
            'name' => 'Blue Suite',
            'description' => 'Sea-facing suite.',
            'price' => 600,
            'capacity' => $capacity,
            'amenities' => ['wifi'],
        ]);

        return [$traveler, $room];
    }
}
