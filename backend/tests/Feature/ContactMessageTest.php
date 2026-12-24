<?php

namespace Tests\Feature;

use App\Models\ContactMessage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ContactMessageTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_submit_contact_message_with_priority_snapshot(): void
    {
        $response = $this->postJson('/api/contact', [
            'name' => 'Sara Travel',
            'email' => 'sara@example.com',
            'subject' => 'Partnership inquiry',
            'message' => 'We would like to discuss a partnership for curated Morocco travel.',
            'category' => 'business',
        ])
            ->assertCreated()
            ->assertJsonPath('estimated_response_time', '24-48 hours');

        $this->assertDatabaseHas('contact_messages', [
            'id' => $response->json('reference_id'),
            'email' => 'sara@example.com',
            'category' => 'business',
            'status' => ContactMessage::STATUS_NEW,
            'priority' => ContactMessage::PRIORITY_HIGH,
        ]);
    }

    public function test_admin_can_list_and_filter_contact_messages(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $message = ContactMessage::create([
            'name' => 'Ali',
            'email' => 'ali@example.com',
            'subject' => 'Need help',
            'message' => 'I need help with my booking details.',
            'category' => 'support',
            'priority' => ContactMessage::PRIORITY_HIGH,
            'status' => ContactMessage::STATUS_NEW,
        ]);
        ContactMessage::create([
            'name' => 'Nora',
            'email' => 'nora@example.com',
            'subject' => 'Hello',
            'message' => 'Just saying hello to the team.',
            'category' => 'general',
            'priority' => ContactMessage::PRIORITY_NORMAL,
            'status' => ContactMessage::STATUS_ARCHIVED,
        ]);

        $this->getJson('/api/admin/contact-messages?status=new&priority=high')
            ->assertOk()
            ->assertJsonPath('data.0.id', $message->id)
            ->assertJsonPath('data.0.priority', ContactMessage::PRIORITY_HIGH)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_admin_can_update_contact_message_triage_and_audit_it(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $message = ContactMessage::create([
            'name' => 'Youssef',
            'email' => 'youssef@example.com',
            'subject' => 'Booking question',
            'message' => 'Can someone help me choose the right tour date?',
            'category' => 'support',
            'priority' => ContactMessage::PRIORITY_NORMAL,
            'status' => ContactMessage::STATUS_NEW,
        ]);

        $this->putJson("/api/admin/contact-messages/{$message->id}", [
            'status' => ContactMessage::STATUS_RESOLVED,
            'priority' => ContactMessage::PRIORITY_HIGH,
        ])
            ->assertOk()
            ->assertJsonPath('data.status', ContactMessage::STATUS_RESOLVED)
            ->assertJsonPath('data.priority', ContactMessage::PRIORITY_HIGH);

        $this->assertNotNull($message->fresh()->resolved_at);
        $this->assertDatabaseHas('moderation_logs', [
            'action_type' => 'contact_message_update',
            'target_type' => ContactMessage::class,
            'target_id' => (string) $message->id,
            'moderator_id' => $admin->id,
            'status' => ContactMessage::STATUS_RESOLVED,
        ]);
    }

    public function test_non_admin_cannot_read_or_update_contact_messages(): void
    {
        $message = ContactMessage::create([
            'name' => 'Guest',
            'email' => 'guest@example.com',
            'subject' => 'Question',
            'message' => 'I have a normal support question.',
            'category' => 'support',
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));

        $this->getJson('/api/admin/contact-messages')->assertForbidden();
        $this->putJson("/api/admin/contact-messages/{$message->id}", [
            'status' => ContactMessage::STATUS_RESOLVED,
        ])->assertForbidden();
    }
}
