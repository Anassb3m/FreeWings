<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Blog;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Professional;
use App\Models\Restaurant;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminModerationTest extends TestCase
{
    use RefreshDatabase;

    public function test_pending_listings_include_all_moderated_catalog_types(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        [$destination, $professional] = $this->catalogOwners();

        Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Pending Hotel',
            'description' => 'Waiting for review.',
            'address' => 'Center',
            'status' => 'pending',
            'image_urls' => [],
        ]);

        Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Pending Restaurant',
            'description' => 'Waiting for review.',
            'location' => 'Center',
            'price_range' => '$$',
            'cuisine_type' => 'Moroccan',
            'opening_hours' => '09:00-22:00',
            'status' => 'pending',
            'image_urls' => [],
        ]);

        Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Pending Tour',
            'description' => 'Waiting for review.',
            'duration' => 1,
            'status' => 'pending',
            'image_urls' => [],
        ]);

        Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Pending Activity',
            'description' => 'Waiting for review.',
            'status' => 'pending',
            'image_urls' => [],
        ]);

        Blog::create([
            'author_id' => User::factory()->create(['role' => 'admin'])->id,
            'title' => 'Draft Blog',
            'content' => 'Waiting for editorial review.',
            'status' => 'draft',
            'image_urls' => [],
        ]);

        $response = $this->getJson('/api/admin/listings/pending')
            ->assertOk()
            ->assertJsonPath('meta.total', 5);

        $types = collect($response->json('data'))->pluck('listing_type')->sort()->values()->all();

        $this->assertSame(['activity', 'blog', 'hotel', 'restaurant', 'tour'], $types);
    }

    public function test_admin_approval_uses_valid_statuses_for_each_listing_type(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        [$destination, $professional] = $this->catalogOwners();

        $activity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Pending Activity',
            'description' => 'Waiting for review.',
            'status' => 'pending',
        ]);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Pending Tour',
            'description' => 'Waiting for review.',
            'duration' => 1,
            'status' => 'pending',
            'is_available' => false,
        ]);

        $blog = Blog::create([
            'author_id' => User::factory()->create(['role' => 'admin'])->id,
            'title' => 'Draft Blog',
            'content' => 'Waiting for editorial review.',
            'status' => 'draft',
        ]);

        $this->postJson("/api/admin/listings/activity/{$activity->id}/reject")
            ->assertOk()
            ->assertJsonPath('listing.status', 'rejected');

        $this->postJson("/api/admin/listings/tour/{$tour->id}/approve")
            ->assertOk()
            ->assertJsonPath('listing.status', 'active')
            ->assertJsonPath('listing.is_available', true);

        $this->postJson("/api/admin/listings/blog/{$blog->id}/approve")
            ->assertOk()
            ->assertJsonPath('listing.status', 'published');

        $this->postJson("/api/admin/listings/tour/{$tour->id}/reject")
            ->assertOk()
            ->assertJsonPath('listing.status', 'rejected')
            ->assertJsonPath('listing.is_available', false);
    }

    private function catalogOwners(): array
    {
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
        ]);

        $destination = Destination::create([
            'name' => 'Chefchaouen',
            'description' => 'Mountain medina.',
            'region' => 'Tanger-Tetouan-Al Hoceima',
            'latitude' => 35.1688,
            'longitude' => -5.2636,
            'image_urls' => [],
        ]);

        return [$destination, $professional];
    }
}
