<?php

namespace Tests\Feature;

use App\Mail\BookingPaymentStatusUpdated;
use App\Mail\BookingStatusUpdated;
use App\Models\Booking;
use App\Models\Destination;
use App\Models\PaymentEvent;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminBookingPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_list_bookings_and_filter_by_payment_status(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $paid = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
        ]);
        $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        $this->getJson('/api/admin/bookings?payment_status=paid')
            ->assertOk()
            ->assertJsonPath('data.0.id', $paid->id)
            ->assertJsonPath('data.0.payment_status', Booking::PAYMENT_PAID)
            ->assertJsonPath('data.0.user.id', $paid->user_id)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('summary.total_bookings', 1)
            ->assertJsonPath('summary.paid_count', 1);

        $this->getJson('/api/admin/bookings?status=confirmed&payment_status=paid&per_page=5')
            ->assertOk()
            ->assertJsonPath('data.0.id', $paid->id)
            ->assertJsonPath('meta.per_page', 5);
    }

    public function test_admin_can_search_booking_reconciliation_by_guest_bookable_reference_and_date(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $target = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'payment_reference' => 'invoice-atlas-555',
            'start_date' => now()->addDays(5)->toDateString(),
            'total_price' => 1200,
        ], [
            'name' => 'Amina Traveler',
            'email' => 'amina.traveler@example.test',
        ], [
            'title' => 'Atlas Ridge Expedition',
            'meeting_point' => 'Imlil trailhead',
        ]);
        $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'start_date' => now()->addDays(20)->toDateString(),
            'total_price' => 600,
        ], [
            'name' => 'Youssef Traveler',
            'email' => 'youssef@example.test',
        ], [
            'title' => 'Coastal Workshop',
            'meeting_point' => 'Essaouira harbor',
        ]);

        $this->getJson('/api/admin/bookings?search=Amina&start_from='.now()->addDays(4)->toDateString().'&start_to='.now()->addDays(6)->toDateString())
            ->assertOk()
            ->assertJsonPath('data.0.id', $target->id)
            ->assertJsonPath('summary.total_bookings', 1)
            ->assertJsonPath('summary.outstanding_confirmed', 1200);

        $this->getJson('/api/admin/bookings?search=trailhead&min_total=1000&max_total=1300')
            ->assertOk()
            ->assertJsonPath('data.0.id', $target->id)
            ->assertJsonPath('summary.unpaid_count', 1);

        $this->getJson('/api/admin/bookings?search=invoice-atlas-555')
            ->assertOk()
            ->assertJsonPath('data.0.id', $target->id);
    }

    public function test_admin_booking_index_rejects_invalid_filters(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->getJson('/api/admin/bookings?status=surprise')
            ->assertStatus(422);

        $this->getJson('/api/admin/bookings?payment_status=wire_pending')
            ->assertStatus(422);

        $this->getJson('/api/admin/bookings?per_page=500')
            ->assertStatus(422);

        $this->getJson('/api/admin/bookings?start_from='.now()->addDays(3)->toDateString().'&start_to='.now()->addDay()->toDateString())
            ->assertStatus(422);

        $this->getJson('/api/admin/bookings?min_total=900&max_total=100')
            ->assertStatus(422);

        $this->getJson('/api/admin/bookings?payment_review=maybe')
            ->assertStatus(422);
    }

    public function test_admin_can_filter_bookings_requiring_payment_review(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $unpaidNearStart = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'start_date' => now()->addDay()->toDateString(),
        ]);
        $paidMissingReference = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_reference' => null,
        ]);
        $cmiMissingAuthorization = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_reference' => 'CMI-TX-MISSING-AUTH',
            'payment_authorization_code' => null,
        ]);
        $healthy = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_reference' => 'CMI-TX-HEALTHY',
            'payment_authorization_code' => 'AUTH-OK',
            'start_date' => now()->addDays(10)->toDateString(),
        ]);

        $response = $this->getJson('/api/admin/bookings?payment_review=1')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('summary.payment_review_count', 3);

        $ids = collect($response->json('data'))->pluck('id')->all();
        $this->assertContains($unpaidNearStart->id, $ids);
        $this->assertContains($paidMissingReference->id, $ids);
        $this->assertContains($cmiMissingAuthorization->id, $ids);
        $this->assertNotContains($healthy->id, $ids);

        $reviewReasons = collect($response->json('data'))->pluck('payment_review_reason')->all();
        $this->assertContains('Confirmed booking is unpaid near start date', $reviewReasons);
        $this->assertContains('Paid booking is missing payment reference', $reviewReasons);
        $this->assertContains('CMI paid booking is missing authorization code', $reviewReasons);
    }

    public function test_admin_can_mark_confirmed_unpaid_booking_as_paid_and_revenue_updates(): void
    {
        Mail::fake();
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $booking = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
            'total_price' => 750,
        ]);

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('revenue_total', 0);

        $this->postJson("/api/admin/bookings/{$booking->id}/mark-paid", [
            'payment_reference' => 'bank-transfer-1001',
            'payment_method' => 'bank_transfer',
            'notes' => 'Matched against bank statement.',
        ])
            ->assertOk()
            ->assertJsonPath('data.payment_status', Booking::PAYMENT_PAID)
            ->assertJsonPath('data.status', Booking::STATUS_CONFIRMED)
            ->assertJsonPath('data.payment_reference', 'bank-transfer-1001')
            ->assertJsonPath('data.meta.lifecycle_events.0.event', 'payment_paid')
            ->assertJsonPath('data.meta.lifecycle_events.0.payment_method', 'bank_transfer');

        $booking->refresh();

        $this->assertSame(Booking::PAYMENT_PAID, $booking->payment_status);
        $this->assertSame('bank-transfer-1001', $booking->payment_reference);
        $this->assertNotNull($booking->paid_at);

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('revenue_total', 750);

        Mail::assertQueued(BookingPaymentStatusUpdated::class, function (BookingPaymentStatusUpdated $mail) use ($booking) {
            return $mail->booking->id === $booking->id
                && $mail->booking->payment_status === Booking::PAYMENT_PAID;
        });
    }

    public function test_admin_can_confirm_and_reject_pending_bookings_from_admin_routes(): void
    {
        Mail::fake();
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $toConfirm = $this->createTourBooking([
            'status' => Booking::STATUS_PENDING,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);
        $toReject = $this->createTourBooking([
            'status' => Booking::STATUS_PENDING,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        $this->postJson("/api/admin/bookings/{$toConfirm->id}/confirm")
            ->assertOk()
            ->assertJsonPath('data.status', Booking::STATUS_CONFIRMED)
            ->assertJsonPath('data.meta.lifecycle_events.0.event', 'confirmed');

        $this->postJson("/api/admin/bookings/{$toReject->id}/reject")
            ->assertOk()
            ->assertJsonPath('data.status', Booking::STATUS_REJECTED)
            ->assertJsonPath('data.meta.lifecycle_events.0.event', 'rejected');

        $this->assertNotNull($toConfirm->fresh()->confirmed_at);
        $this->assertNotNull($toReject->fresh()->rejected_at);

        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'booking_confirmation',
            'target_type' => Booking::class,
            'target_id' => $toConfirm->id,
            'moderator_id' => $admin->id,
            'status' => 'approved',
        ]);
        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'booking_rejection',
            'target_type' => Booking::class,
            'target_id' => $toReject->id,
            'moderator_id' => $admin->id,
            'status' => 'rejected',
        ]);

        Mail::assertQueued(BookingStatusUpdated::class, function (BookingStatusUpdated $mail) use ($toConfirm) {
            return $mail->booking->id === $toConfirm->id
                && $mail->booking->status === Booking::STATUS_CONFIRMED;
        });
        Mail::assertQueued(BookingStatusUpdated::class, function (BookingStatusUpdated $mail) use ($toReject) {
            return $mail->booking->id === $toReject->id
                && $mail->booking->status === Booking::STATUS_REJECTED;
        });
    }

    public function test_admin_payment_reconciliation_rejects_invalid_transitions(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $pending = $this->createTourBooking([
            'status' => Booking::STATUS_PENDING,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);
        $paid = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
        ]);
        $unpaid = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        $this->postJson("/api/admin/bookings/{$pending->id}/mark-paid")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Only confirmed bookings can be marked as paid.');

        $this->postJson("/api/admin/bookings/{$paid->id}/mark-paid")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Only unpaid bookings can be marked as paid.');

        $this->postJson("/api/admin/bookings/{$unpaid->id}/refund")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Only paid bookings can be refunded.');
    }

    public function test_admin_can_refund_paid_booking_and_remove_it_from_revenue(): void
    {
        Mail::fake();
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $booking = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'total_price' => 900,
        ]);

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('revenue_total', 900);

        $this->postJson("/api/admin/bookings/{$booking->id}/refund", [
            'reason' => 'Traveler requested cancellation inside policy.',
        ])
            ->assertOk()
            ->assertJsonPath('data.payment_status', Booking::PAYMENT_REFUNDED)
            ->assertJsonPath('data.meta.lifecycle_events.0.event', 'payment_refunded')
            ->assertJsonPath('data.meta.lifecycle_events.0.reason', 'Traveler requested cancellation inside policy.')
            ->assertJsonPath('data.meta.lifecycle_events.0.refund_method', 'manual');

        $this->assertNotNull($booking->fresh()->refunded_at);

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('revenue_total', 0);

        Mail::assertQueued(BookingPaymentStatusUpdated::class, function (BookingPaymentStatusUpdated $mail) use ($booking) {
            return $mail->booking->id === $booking->id
                && $mail->booking->payment_status === Booking::PAYMENT_REFUNDED;
        });
    }

    public function test_virtual_cmi_refund_auto_generates_reference_and_records_reconciliation_data(): void
    {
        Mail::fake();
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $booking = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_PAID,
            'payment_provider' => PaymentEvent::PROVIDER_CMI,
            'payment_reference' => 'CMI-TX-REFUND-1',
            'payment_authorization_code' => 'AUTH-REFUND',
            'payment_gateway_status' => 'approved',
            'total_price' => 1100,
        ]);

        $response = $this->postJson("/api/admin/bookings/{$booking->id}/refund", [
            'reason' => 'Partner cancellation.',
            'notes' => 'Matched in CMI back-office refund report.',
        ])
            ->assertOk()
            ->assertJsonPath('data.payment_status', Booking::PAYMENT_REFUNDED)
            ->assertJsonPath('data.payment_gateway_status', 'refunded')
            ->assertJsonPath('data.meta.lifecycle_events.0.refund_method', 'cmi_backoffice')
            ->assertJsonPath('data.meta.lifecycle_events.0.refunded_amount', 1100)
            ->assertJsonPath('data.needs_payment_review', false);

        $this->assertStringStartsWith(
            'CMI-VIRTUAL-REFUND-',
            $response->json('data.meta.lifecycle_events.0.refund_reference')
        );

        $booking->refresh();
        $this->assertSame(Booking::PAYMENT_REFUNDED, $booking->payment_status);
        $this->assertSame('refunded', $booking->payment_gateway_status);
        $this->assertNotNull($booking->refunded_at);
        $this->assertDatabaseHas('payment_events', [
            'provider' => PaymentEvent::PROVIDER_CMI,
            'booking_id' => $booking->id,
            'event_type' => 'refund_reconciled',
            'status' => PaymentEvent::STATUS_PROCESSED,
        ]);

        Mail::assertQueued(BookingPaymentStatusUpdated::class, function (BookingPaymentStatusUpdated $mail) use ($booking) {
            return $mail->booking->id === $booking->id
                && $mail->booking->payment_status === Booking::PAYMENT_REFUNDED;
        });
    }

    public function test_non_admin_cannot_reconcile_booking_payments(): void
    {
        $booking = $this->createTourBooking([
            'status' => Booking::STATUS_CONFIRMED,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));

        $this->getJson('/api/admin/bookings')->assertForbidden();
        $this->postJson("/api/admin/bookings/{$booking->id}/mark-paid")->assertForbidden();
    }

    private function createTourBooking(array $attributes = [], array $travelerAttributes = [], array $tourAttributes = []): Booking
    {
        $traveler = User::factory()->create(array_merge(['role' => 'traveler'], $travelerAttributes));
        $professional = Professional::factory()->create();
        $destination = Destination::create([
            'name' => 'Essaouira',
            'description' => 'Atlantic craft city.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5085,
            'longitude' => -9.7595,
            'image_urls' => [],
        ]);
        $tour = Tour::create(array_merge([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Coastal Workshop',
            'description' => 'Local makers and ocean air.',
            'duration' => 1,
            'price' => 300,
            'capacity' => 8,
            'image_urls' => [],
        ], $tourAttributes));

        return Booking::create(array_merge([
            'user_id' => $traveler->id,
            'bookable_id' => $tour->id,
            'bookable_type' => Tour::class,
            'start_date' => now()->addDay(),
            'guests_count' => 2,
            'total_price' => 600,
            'status' => Booking::STATUS_PENDING,
            'payment_status' => Booking::PAYMENT_UNPAID,
        ], $attributes));
    }
}
