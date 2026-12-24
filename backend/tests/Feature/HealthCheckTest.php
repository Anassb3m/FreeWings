<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\ContactMessage;
use App\Models\Destination;
use App\Models\PaymentEvent;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HealthCheckTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_health_returns_safe_status_and_request_id(): void
    {
        $this->withHeader('X-Request-Id', 'fw-test-health-123')
            ->getJson('/api/health')
            ->assertOk()
            ->assertHeader('X-Request-Id', 'fw-test-health-123')
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('request_id', 'fw-test-health-123')
            ->assertJsonStructure([
                'status',
                'service',
                'checked_at',
                'request_id',
                'checks' => [
                    'database' => ['status'],
                    'storage' => ['status'],
                ],
            ])
            ->assertJsonMissingPath('environment')
            ->assertJsonMissingPath('operations');
    }

    public function test_admin_health_requires_admin_and_returns_operations_snapshot(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        Sanctum::actingAs($traveler);

        $this->getJson('/api/admin/health')->assertForbidden();

        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $professionalUser = User::factory()->create(['role' => 'professional']);
        Professional::factory()->create([
            'user_id' => $professionalUser->id,
            'verification_status' => 'pending',
        ]);
        ContactMessage::create([
            'name' => 'Amina',
            'email' => 'amina@example.test',
            'subject' => 'Private itinerary',
            'message' => 'Can you help with a private Sahara itinerary?',
            'category' => 'booking',
            'status' => ContactMessage::STATUS_NEW,
            'priority' => ContactMessage::PRIORITY_HIGH,
        ]);
        $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 700,
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-HEALTH-FAILED',
            'event_type' => 'invalid_signature',
            'status' => PaymentEvent::STATUS_FAILED,
            'payload' => ['oid' => 'FW-CMI-HEALTH-1'],
            'received_at' => now(),
            'processed_at' => now(),
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-HEALTH-STALE',
            'event_type' => 'Approved',
            'status' => PaymentEvent::STATUS_RECEIVED,
            'payload' => ['oid' => 'FW-CMI-HEALTH-2'],
            'received_at' => now()->subMinutes(30),
        ]);

        $this->withHeader('X-Request-Id', 'fw-admin-health-123')
            ->getJson('/api/admin/health')
            ->assertOk()
            ->assertHeader('X-Request-Id', 'fw-admin-health-123')
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('request_id', 'fw-admin-health-123')
            ->assertJsonPath('operations.confirmed_unpaid_bookings', 1)
            ->assertJsonPath('operations.confirmed_unpaid_total_mad', 700)
            ->assertJsonPath('operations.cmi_events_need_review', 2)
            ->assertJsonPath('operations.cmi_stale_received_events', 1)
            ->assertJsonPath('operations.cmi_failed_events', 1)
            ->assertJsonPath('operations.cmi_unmatched_events', 1)
            ->assertJsonPath('operations.pending_partner_verifications', 1)
            ->assertJsonPath('operations.open_support_messages', 1)
            ->assertJsonStructure([
                'checks' => [
                    'database' => ['status', 'latency_ms', 'connection'],
                    'cache' => ['status', 'latency_ms', 'store'],
                    'storage' => ['status', 'latency_ms', 'path', 'free_bytes'],
                    'queue' => ['status', 'driver', 'observed_at'],
                ],
                'platform' => ['load', 'memory', 'storage'],
                'operations',
            ]);
    }

    public function test_invalid_inbound_request_id_is_replaced(): void
    {
        $response = $this->withHeader('X-Request-Id', 'bad value with spaces')
            ->getJson('/api/health')
            ->assertOk()
            ->assertHeader('X-Request-Id');

        $this->assertNotSame('bad value with spaces', $response->headers->get('X-Request-Id'));
    }

    private function createTourBooking(array $attributes = []): Booking
    {
        $destination = Destination::create([
            'name' => 'Essaouira',
            'description' => 'Atlantic craft city.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5085,
            'longitude' => -9.7595,
            'image_urls' => [],
        ]);
        $professional = Professional::factory()->create([
            'verification_status' => 'verified',
        ]);
        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Coastal Workshop',
            'description' => 'Local makers and ocean air.',
            'duration' => 1,
            'price' => 300,
            'capacity' => 8,
            'image_urls' => [],
        ]);

        return Booking::create(array_merge([
            'user_id' => User::factory()->create(['role' => 'traveler'])->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDays(10)->toDateString(),
            'guests_count' => 2,
            'total_price' => 500,
            'status' => Booking::STATUS_PENDING,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ], $attributes));
    }
}
