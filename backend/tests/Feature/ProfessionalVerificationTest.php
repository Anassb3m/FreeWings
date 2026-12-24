<?php

namespace Tests\Feature;

use App\Models\Professional;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfessionalVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_professional_can_submit_verification_documents(): void
    {
        Storage::fake('public');

        $professional = Professional::factory()->create();
        Sanctum::actingAs($professional->user);

        $response = $this->postJson('/api/professional/verify', [
            'license_number' => 'MA-TRAVEL-2026',
            'document' => UploadedFile::fake()->create('license.pdf', 256, 'application/pdf'),
        ])
            ->assertOk()
            ->assertJsonPath('data.id', $professional->id)
            ->assertJsonPath('data.verification_status', 'pending')
            ->assertJsonPath('data.license_number', 'MA-TRAVEL-2026');

        $documentPath = $response->json('data.verification_document');

        $this->assertIsString($documentPath);
        $this->assertStringStartsWith('professional-docs/', $documentPath);
        Storage::disk('public')->assertExists($documentPath);

        $this->assertDatabaseHas('professionals', [
            'id' => $professional->id,
            'license_number' => 'MA-TRAVEL-2026',
            'verification_status' => 'pending',
            'verification_document' => $documentPath,
        ]);
    }

    public function test_verification_submission_requires_professional_profile(): void
    {
        Storage::fake('public');

        $user = User::factory()->create(['role' => 'professional']);
        Sanctum::actingAs($user);

        $this->postJson('/api/professional/verify', [
            'license_number' => 'MA-MISSING-PROFILE',
            'document' => UploadedFile::fake()->create('license.pdf', 128, 'application/pdf'),
        ])
            ->assertNotFound()
            ->assertJsonPath('message', 'Professional profile not found');
    }

    public function test_verification_submission_rejects_invalid_documents(): void
    {
        Storage::fake('public');

        $professional = Professional::factory()->create();
        Sanctum::actingAs($professional->user);

        $this->postJson('/api/professional/verify', [
            'license_number' => 'MA-BAD-DOC',
            'document' => UploadedFile::fake()->create('license.exe', 128, 'application/octet-stream'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('document');
    }

    public function test_professional_can_update_schedule_with_resource_response(): void
    {
        $professional = Professional::factory()->create();
        Sanctum::actingAs($professional->user);

        $schedule = [
            ['day' => 'monday', 'hours' => '09:00-17:00'],
            ['day' => 'saturday', 'hours' => '10:00-14:00'],
        ];

        $this->putJson('/api/professional/schedule', ['schedule' => $schedule])
            ->assertOk()
            ->assertJsonPath('data.id', $professional->id)
            ->assertJsonPath('data.schedule.0.day', 'monday')
            ->assertJsonPath('data.schedule.1.hours', '10:00-14:00');

        // Assert decoded persisted structure; PostgreSQL's json type has no equality operator.
        $this->assertSame($schedule, $professional->fresh()->schedule);
    }

    public function test_professional_schedule_rejects_invalid_days(): void
    {
        $professional = Professional::factory()->create();
        Sanctum::actingAs($professional->user);

        $this->putJson('/api/professional/schedule', [
            'schedule' => [
                ['day' => 'someday', 'hours' => '09:00-17:00'],
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('schedule.0.day');
    }
}
