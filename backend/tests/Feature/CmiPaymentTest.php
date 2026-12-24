<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Destination;
use App\Models\PaymentEvent;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use App\Services\CmiPaymentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CmiPaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Config::set('services.cmi.environment', 'mock');
        Config::set('services.cmi.certification_enabled', false);
        Config::set('services.cmi.client_id', 'test-client');
        Config::set('services.cmi.store_key', 'test-store-key-123456');
        Config::set('services.cmi.gateway_url', 'https://payment.cmi.co.ma/fim/est3Dgate');
        Config::set('services.cmi.ok_url', 'https://freewings.test/payment/cmi/success');
        Config::set('services.cmi.fail_url', 'https://freewings.test/payment/cmi/failure');
        Config::set('services.cmi.callback_url', 'https://freewings.test/api/payments/cmi/callback');
        Config::set('services.cmi.production_gateway_host', 'payment.cmi.co.ma');
    }

    public function test_traveler_can_create_signed_cmi_checkout_for_confirmed_unpaid_booking(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 750,
        ]);
        Sanctum::actingAs($traveler);

        $response = $this->postJson("/api/user/bookings/{$booking->id}/payments/cmi/checkout")
            ->assertOk()
            ->assertJsonPath('gateway_url', 'http://localhost:8000/api/payments/cmi/mock-gateway')
            ->assertJsonPath('method', 'POST')
            ->assertJsonPath('fields.clientid', 'test-client')
            ->assertJsonPath('fields.amount', '750.00')
            ->assertJsonPath('fields.currency', '504')
            ->assertJsonPath('fields.storetype', '3D_PAY_HOSTING')
            ->assertJsonPath('booking.payment_provider', PaymentEvent::PROVIDER_CMI);

        $fields = $response->json('fields');
        $this->assertNotEmpty($fields['HASH']);
        $this->assertNotEmpty($fields['oid']);

        $this->assertDatabaseHas('bookings', [
            'id' => $booking->id,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => $fields['oid'],
            'payment_gateway_status' => 'checkout_created',
        ]);
    }

    public function test_cmi_checkout_rejects_wrong_owner_and_invalid_state(): void
    {
        $owner = User::factory()->create(['role' => 'traveler']);
        $other = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($owner, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        Sanctum::actingAs($other);
        $this->postJson("/api/user/bookings/{$booking->id}/payments/cmi/checkout")->assertForbidden();

        Sanctum::actingAs($owner);
        $booking->update(['payment_status' => Booking::PAYMENT_PAID]);
        $this->postJson("/api/user/bookings/{$booking->id}/payments/cmi/checkout")->assertStatus(409);
    }

    public function test_traveler_can_resolve_cmi_payment_status_by_order_or_booking(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-STATUS-1',
            'payment_gateway_status' => 'approved',
            'payment_reference' => 'CMI-TX-STATUS-1',
            'payment_authorization_code' => 'AUTH99',
            'paid_at' => now(),
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-TX-STATUS-1',
            'booking_id' => $booking->id,
            'event_type' => 'Approved',
            'status' => PaymentEvent::STATUS_PROCESSED,
            'payload' => ['oid' => 'FW-CMI-STATUS-1'],
            'received_at' => now(),
            'processed_at' => now(),
        ]);

        Sanctum::actingAs($traveler);

        $this->getJson('/api/user/payments/cmi/status?order_id=FW-CMI-STATUS-1')
            ->assertOk()
            ->assertJsonPath('booking.id', $booking->id)
            ->assertJsonPath('payment.order_id', 'FW-CMI-STATUS-1')
            ->assertJsonPath('payment.status', Booking::PAYMENT_PAID)
            ->assertJsonPath('payment.gateway_status', 'approved')
            ->assertJsonPath('payment.reference', 'CMI-TX-STATUS-1')
            ->assertJsonPath('payment.authorization_code', 'AUTH99')
            ->assertJsonPath('payment.latest_event_status', PaymentEvent::STATUS_PROCESSED);

        $this->getJson("/api/user/payments/cmi/status?booking_id={$booking->id}")
            ->assertOk()
            ->assertJsonPath('payment.order_id', 'FW-CMI-STATUS-1');
    }

    public function test_cmi_status_is_owner_only_and_requires_identifier(): void
    {
        $owner = User::factory()->create(['role' => 'traveler']);
        $other = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($owner, [
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-PRIVATE',
        ]);

        Sanctum::actingAs($other);
        $this->getJson('/api/user/payments/cmi/status?order_id=FW-CMI-PRIVATE')
            ->assertNotFound();
        $this->getJson("/api/user/payments/cmi/status?booking_id={$booking->id}")
            ->assertNotFound();

        Sanctum::actingAs($owner);
        $this->getJson('/api/user/payments/cmi/status')
            ->assertStatus(422);
    }

    public function test_valid_cmi_callback_marks_booking_paid_once(): void
    {
        Mail::fake();
        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 900,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-ORDER-1',
        ]);
        $payload = $this->signedCmiPayload([
            'oid' => 'FW-CMI-ORDER-1',
            'amount' => '900.00',
            'ProcReturnCode' => '00',
            'Response' => 'Approved',
            'mdStatus' => '1',
            'TransId' => 'CMI-TX-001',
            'AuthCode' => 'AUTH42',
        ]);

        $this->post('/api/payments/cmi/callback', $payload)
            ->assertOk()
            ->assertSeeText('OK');

        $this->assertDatabaseHas('bookings', [
            'id' => $booking->id,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_reference' => 'CMI-TX-001',
            'payment_gateway_status' => 'approved',
            'payment_authorization_code' => 'AUTH42',
        ]);
        $this->assertDatabaseHas('payment_events', [
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-TX-001',
            'booking_id' => $booking->id,
            'status' => PaymentEvent::STATUS_PROCESSED,
        ]);

        $this->post('/api/payments/cmi/callback', $payload)
            ->assertOk()
            ->assertSeeText('OK');

        $this->assertSame(1, PaymentEvent::where('event_id', 'CMI-TX-001')->count());
    }

    public function test_mock_gateway_decline_and_cancel_keep_booking_unpaid_with_audited_events(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $declined = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 700,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-MOCK-DECLINED',
        ]);
        $cancelled = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 650,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-MOCK-CANCELLED',
        ]);

        $declinedResponse = $this->post('/api/payments/cmi/mock-gateway', $this->mockGatewayPayload($declined, 'decline'))
            ->assertRedirect();
        $cancelledResponse = $this->post('/api/payments/cmi/mock-gateway', $this->mockGatewayPayload($cancelled, 'cancel'))
            ->assertRedirect();

        $this->assertStringContainsString('virtual_result=declined', $declinedResponse->headers->get('Location'));
        $this->assertStringContainsString('virtual_result=cancelled', $cancelledResponse->headers->get('Location'));

        $this->assertDatabaseHas('bookings', [
            'id' => $declined->id,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'payment_gateway_status' => 'declined',
        ]);
        $this->assertDatabaseHas('bookings', [
            'id' => $cancelled->id,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'payment_gateway_status' => 'cancelled',
        ]);
        $this->assertSame(2, PaymentEvent::whereIn('booking_id', [$declined->id, $cancelled->id])->count());
    }

    public function test_mock_gateway_authorizes_virtual_card_like_hosted_payment(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $approved = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 700,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-MOCK-CARD-APPROVED',
        ]);
        $declined = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 700,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-MOCK-CARD-DECLINED',
        ]);

        $approvedResponse = $this->post('/api/payments/cmi/mock-gateway', [
            ...$this->mockGatewayPayload($approved, 'pay'),
            'card_number' => '4111 1111 1111 1111',
        ])->assertRedirect();
        $declinedResponse = $this->post('/api/payments/cmi/mock-gateway', [
            ...$this->mockGatewayPayload($declined, 'pay'),
            'card_number' => '4000 0000 0000 0002',
        ])->assertRedirect();

        $this->assertStringContainsString('virtual_result=approved', $approvedResponse->headers->get('Location'));
        $this->assertStringContainsString('virtual_result=declined', $declinedResponse->headers->get('Location'));
        $this->assertDatabaseHas('bookings', [
            'id' => $approved->id,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_gateway_status' => 'approved',
        ]);
        $this->assertDatabaseHas('bookings', [
            'id' => $declined->id,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'payment_gateway_status' => 'declined',
        ]);
    }

    public function test_mock_gateway_rejects_invalid_virtual_card_inputs_without_storing_card_data(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 700,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-MOCK-CARD-INVALID',
        ]);

        $response = $this->post('/api/payments/cmi/mock-gateway', [
            ...$this->mockGatewayPayload($booking, 'pay'),
            'card_number' => '1234',
            'expiry_month' => '01',
            'expiry_year' => '20',
            'cvv' => '1',
            'secure_code' => '12',
        ])
            ->assertStatus(422)
            ->assertSee('Payment could not be authorized.', false)
            ->assertSee('Enter a valid virtual card number.', false);

        $this->assertDatabaseMissing('payment_events', [
            'booking_id' => $booking->id,
        ]);
    }

    public function test_mock_gateway_form_renders_styled_values_and_checkout_csp(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 700,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-MOCK-FORM',
        ]);
        $payload = $this->mockGatewayPayload($booking, '');
        unset($payload['mock_action']);

        $response = $this->post('/api/payments/cmi/mock-gateway', $payload)
            ->assertOk()
            ->assertSee('FW-MOCK-FORM', false)
            ->assertSee('700.00 MAD', false)
            ->assertSee('class="checkout"', false)
            ->assertSee('Card authorization', false)
            ->assertSee('4111 1111 1111 1111', false)
            ->assertDontSee('{$oid}', false)
            ->assertDontSee('{$amount}', false);

        $csp = $response->headers->get('Content-Security-Policy');

        $this->assertIsString($csp);
        $this->assertStringContainsString("style-src 'nonce-", $csp);
        $this->assertStringContainsString("form-action 'self'", $csp);
    }

    public function test_cmi_callback_rejects_invalid_hash_and_amount_mismatch(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 900,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-ORDER-2',
        ]);

        $this->post('/api/payments/cmi/callback', [
            'oid' => 'FW-CMI-ORDER-2',
            'amount' => '900.00',
            'ProcReturnCode' => '00',
            'HASH' => 'invalid',
        ])
            ->assertStatus(400)
            ->assertSeeText('INVALID_HASH');

        $payload = $this->signedCmiPayload([
            'oid' => 'FW-CMI-ORDER-2',
            'amount' => '901.00',
            'ProcReturnCode' => '00',
            'Response' => 'Approved',
            'mdStatus' => '1',
            'TransId' => 'CMI-TX-002',
            'AuthCode' => 'AUTH43',
        ]);

        $this->post('/api/payments/cmi/callback', $payload)
            ->assertStatus(409)
            ->assertSeeText('AMOUNT_MISMATCH');

        $this->assertDatabaseHas('bookings', [
            'id' => $booking->id,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);
        $this->assertDatabaseHas('payment_events', [
            'event_id' => 'CMI-TX-002',
            'status' => PaymentEvent::STATUS_FAILED,
        ]);
    }

    public function test_admin_can_list_and_filter_cmi_payment_events(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-ORDER-3',
            'payment_reference' => 'CMI-TX-003',
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-TX-003',
            'booking_id' => $booking->id,
            'event_type' => 'Approved',
            'status' => PaymentEvent::STATUS_PROCESSED,
            'payload' => ['oid' => 'FW-CMI-ORDER-3'],
            'received_at' => now(),
            'processed_at' => now(),
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-TX-FAILED',
            'event_type' => 'invalid_signature',
            'status' => PaymentEvent::STATUS_FAILED,
            'payload' => ['oid' => 'FW-CMI-ORDER-4'],
            'received_at' => now(),
            'processed_at' => now(),
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-TX-UNKNOWN',
            'event_type' => 'unknown_order',
            'status' => PaymentEvent::STATUS_IGNORED,
            'payload' => ['oid' => 'FW-CMI-ORDER-404'],
            'received_at' => now()->subMinutes(20),
            'processed_at' => now()->subMinutes(20),
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-TX-STALE',
            'event_type' => 'Approved',
            'status' => PaymentEvent::STATUS_RECEIVED,
            'payload' => ['oid' => 'FW-CMI-ORDER-5'],
            'received_at' => now()->subMinutes(30),
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));
        $this->getJson('/api/admin/payment-events')->assertForbidden();

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->getJson('/api/admin/payment-events?provider=cmi&status=processed&search=CMI-TX-003&received_from='.now()->subDay()->toDateString().'&received_to='.now()->toDateString())
            ->assertOk()
            ->assertJsonPath('data.0.event_id', 'CMI-TX-003')
            ->assertJsonPath('data.0.booking.id', $booking->id)
            ->assertJsonPath('data.0.needs_review', false)
            ->assertJsonPath('summary.total', 4)
            ->assertJsonPath('summary.processed', 1)
            ->assertJsonPath('summary.failed', 1)
            ->assertJsonPath('summary.ignored', 1)
            ->assertJsonPath('summary.stale_received', 1)
            ->assertJsonPath('summary.needs_review', 3)
            ->assertJsonPath('summary.unmatched', 2);

        $exceptions = $this->getJson('/api/admin/payment-events?exception=1')
            ->assertOk()
            ->assertJsonPath('meta.total', 3);
        $exceptionIds = collect($exceptions->json('data'))->pluck('event_id')->all();
        $this->assertContains('CMI-TX-FAILED', $exceptionIds);
        $this->assertContains('CMI-TX-UNKNOWN', $exceptionIds);
        $this->assertContains('CMI-TX-STALE', $exceptionIds);
        $this->assertNotContains('CMI-TX-003', $exceptionIds);

        $this->getJson('/api/admin/payment-events?status=surprise')->assertStatus(422);
        $this->getJson('/api/admin/payment-events?per_page=500')->assertStatus(422);
        $this->getJson('/api/admin/payment-events?received_from='.now()->toDateString().'&received_to='.now()->subDay()->toDateString())->assertStatus(422);
    }

    public function test_admin_can_export_filtered_cmi_reconciliation_csv_without_raw_payloads(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler', 'name' => '=1+1']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-EXPORT-1',
            'payment_gateway_status' => 'approved',
            'payment_reference' => 'CMI-TX-EXPORT-1',
            'payment_authorization_code' => 'AUTH77',
            'total_price' => 1250,
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-TX-EXPORT-1',
            'booking_id' => $booking->id,
            'event_type' => 'Approved',
            'status' => PaymentEvent::STATUS_PROCESSED,
            // Synthetic payment-network test number; the export must omit the raw payload.
            'payload' => ['oid' => 'FW-CMI-EXPORT-1', 'card_number' => '4111111111111111'],
            'received_at' => now(),
            'processed_at' => now(),
        ]);
        PaymentEvent::create([
            'provider' => PaymentEvent::PROVIDER_CMI,
            'event_id' => 'CMI-TX-EXPORT-OLD',
            'event_type' => 'Approved',
            'status' => PaymentEvent::STATUS_PROCESSED,
            'payload' => ['oid' => 'FW-CMI-EXPORT-OLD'],
            'received_at' => now()->subDays(10),
            'processed_at' => now()->subDays(10),
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));
        $this->get('/api/admin/payment-events/export')->assertForbidden();

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $response = $this->get('/api/admin/payment-events/export?provider=cmi&status=processed&received_from='.now()->subDay()->toDateString().'&search=EXPORT-1')
            ->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');

        $csv = $response->streamedContent();

        $this->assertStringContainsString('received_at,processed_at,provider,status,event_type,event_id,booking_id,order_id,payment_reference,payment_status,gateway_status,authorization_code,needs_review,review_reason,total_price_mad,traveler_name,traveler_email,listing', $csv);
        $this->assertStringContainsString('CMI-TX-EXPORT-1', $csv);
        $this->assertStringContainsString('FW-CMI-EXPORT-1', $csv);
        $this->assertStringContainsString('AUTH77', $csv);
        $this->assertStringContainsString(',no,,1250.00,', $csv);
        $this->assertStringContainsString("'=1+1", $csv); // formula-like names are escaped
        $this->assertStringNotContainsString(',=1+1,', $csv);
        $this->assertStringNotContainsString('CMI-TX-EXPORT-OLD', $csv);
        $this->assertStringNotContainsString('4111111111111111', $csv);
        $this->assertStringNotContainsString('card_number', $csv);
    }

    public function test_admin_can_review_cmi_configuration_without_secrets(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));
        $this->getJson('/api/admin/payments/cmi/configuration')->assertForbidden();

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->getJson('/api/admin/payments/cmi/configuration')
            ->assertOk()
            ->assertJsonPath('environment', 'mock')
            ->assertJsonPath('ready_for_checkout', true)
            ->assertJsonPath('blocking_count', 0)
            ->assertJsonPath('public_config.currency', '504')
            ->assertJsonMissingPath('store_key')
            ->assertJsonMissingPath('client_id');
    }

    public function test_admin_can_generate_signed_cmi_certification_payload_when_enabled(): void
    {
        Config::set('services.cmi.environment', 'certification');
        Config::set('services.cmi.certification_enabled', true);

        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 1200,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-CERT-1',
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $response = $this->postJson('/api/admin/payments/cmi/certification-payload', [
            'booking_id' => $booking->id,
            'scenario' => 'declined',
        ])
            ->assertOk()
            ->assertJsonPath('environment', 'certification')
            ->assertJsonPath('scenario', 'declined')
            ->assertJsonPath('payload.oid', 'FW-CMI-CERT-1')
            ->assertJsonPath('payload.amount', '1200.00')
            ->assertJsonPath('payload.Response', 'Declined')
            ->assertJsonPath('payload.ProcReturnCode', '05');

        $payload = $response->json('payload');
        $this->assertTrue(app(CmiPaymentService::class)->verifyCallback($payload));
    }

    public function test_cmi_certification_payload_endpoint_is_available_in_mock_mode(): void
    {
        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler);

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->postJson('/api/admin/payments/cmi/certification-payload', [
            'booking_id' => $booking->id,
        ])
            ->assertOk()
            ->assertJsonPath('environment', 'mock')
            ->assertJsonPath('scenario', 'approved');
    }

    public function test_admin_can_replay_approved_cmi_certification_callback(): void
    {
        Config::set('services.cmi.environment', 'certification');
        Config::set('services.cmi.certification_enabled', true);

        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 800,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-REPLAY-APPROVED',
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->postJson('/api/admin/payments/cmi/certification-replay', [
            'booking_id' => $booking->id,
            'scenario' => 'approved',
        ])
            ->assertOk()
            ->assertJsonPath('environment', 'certification')
            ->assertJsonPath('scenario', 'approved')
            ->assertJsonPath('gateway_result.status_code', 200)
            ->assertJsonPath('gateway_result.body', 'OK')
            ->assertJsonPath('booking.payment_status', Booking::PAYMENT_PAID)
            ->assertJsonPath('booking.payment_gateway_status', 'approved')
            ->assertJsonPath('event.status', PaymentEvent::STATUS_PROCESSED);

        $this->assertDatabaseHas('bookings', [
            'id' => $booking->id,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_gateway_status' => 'approved',
        ]);
    }

    public function test_admin_can_replay_declined_cmi_certification_callback(): void
    {
        Config::set('services.cmi.environment', 'certification');
        Config::set('services.cmi.certification_enabled', true);

        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 800,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-REPLAY-DECLINED',
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->postJson('/api/admin/payments/cmi/certification-replay', [
            'booking_id' => $booking->id,
            'scenario' => 'declined',
        ])
            ->assertOk()
            ->assertJsonPath('gateway_result.status_code', 200)
            ->assertJsonPath('gateway_result.body', 'OK')
            ->assertJsonPath('booking.payment_status', Booking::PAYMENT_UNPAID)
            ->assertJsonPath('booking.payment_gateway_status', 'declined')
            ->assertJsonPath('event.status', PaymentEvent::STATUS_PROCESSED);
    }

    public function test_cmi_certification_replay_records_amount_mismatch_without_charging(): void
    {
        Config::set('services.cmi.environment', 'certification');
        Config::set('services.cmi.certification_enabled', true);

        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler, [
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 800,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_order_id' => 'FW-CMI-REPLAY-MISMATCH',
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->postJson('/api/admin/payments/cmi/certification-replay', [
            'booking_id' => $booking->id,
            'scenario' => 'approved',
            'amount' => 801,
        ])
            ->assertOk()
            ->assertJsonPath('gateway_result.status_code', 409)
            ->assertJsonPath('gateway_result.body', 'AMOUNT_MISMATCH')
            ->assertJsonPath('booking.payment_status', Booking::PAYMENT_UNPAID)
            ->assertJsonPath('event.status', PaymentEvent::STATUS_FAILED);
    }

    public function test_cmi_certification_replay_is_blocked_in_production_mode(): void
    {
        Config::set('services.cmi.environment', 'production');
        Config::set('services.cmi.certification_enabled', true);

        $traveler = User::factory()->create(['role' => 'traveler']);
        $booking = $this->createTourBooking($traveler);

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->postJson('/api/admin/payments/cmi/certification-replay', [
            'booking_id' => $booking->id,
            'scenario' => 'approved',
        ])->assertForbidden();
    }

    private function signedCmiPayload(array $payload): array
    {
        $payload = [
            'clientid' => 'test-client',
            'currency' => '504',
            'encoding' => 'UTF-8',
            ...$payload,
        ];
        $payload['HASH'] = app(CmiPaymentService::class)->hash($payload);

        return $payload;
    }

    private function mockGatewayPayload(Booking $booking, string $action): array
    {
        $payload = [
            'amount' => app(CmiPaymentService::class)->formatAmount((float) $booking->total_price),
            'oid' => $booking->payment_order_id,
            'callbackUrl' => 'http://localhost/api/payments/cmi/callback',
            'okUrl' => 'http://localhost/payment/cmi/success',
            'failUrl' => 'http://localhost/payment/cmi/failure',
            'mock_action' => $action,
        ];

        if ($action !== '' && $action !== 'cancel') {
            $payload = [
                ...$payload,
                'card_holder' => 'Anass FreeWings',
                'card_number' => '4111 1111 1111 1111',
                'expiry_month' => now()->addYear()->format('m'),
                'expiry_year' => now()->addYear()->format('y'),
                'cvv' => '123',
                'secure_code' => '123456',
            ];
        }

        return $payload;
    }

    private function createTourBooking(User $traveler, array $attributes = []): Booking
    {
        $destination = Destination::create([
            'name' => 'Marrakech',
            'description' => 'Red city.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'image_urls' => [],
        ]);
        $professional = Professional::factory()->create([
            'verification_status' => 'verified',
        ]);
        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Medina Private Walk',
            'description' => 'Guided old city route.',
            'duration' => 1,
            'price' => 300,
            'capacity' => 8,
            'image_urls' => [],
        ]);

        return Booking::create([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDays(7)->toDateString(),
            'guests_count' => 2,
            'total_price' => 600,
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            ...$attributes,
        ]);
    }
}
