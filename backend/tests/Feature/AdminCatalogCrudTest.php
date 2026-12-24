<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Blog;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminCatalogCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_cannot_access_admin_catalog_routes(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'traveler']));

        $this->getJson('/api/admin/hotels')->assertForbidden();
    }

    public function test_admin_can_create_core_catalog_resources_with_resource_shape(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $destinationResponse = $this->postJson('/api/admin/destinations', [
            'name' => 'Tangier',
            'description' => 'A coastal gateway between continents.',
            'region' => 'Tanger-Tetouan-Al Hoceima',
            'latitude' => 35.7595,
            'longitude' => -5.834,
            'image_url' => 'https://example.com/tangier.jpg',
        ])->assertCreated();

        $destinationResponse
            ->assertJsonPath('data.name', 'Tangier')
            ->assertJsonPath('data.image_url', 'https://example.com/tangier.jpg')
            ->assertJsonPath('data.image_urls.0', 'https://example.com/tangier.jpg');

        $destinationId = $destinationResponse->json('data.id');

        $hotelResponse = $this->postJson('/api/admin/hotels', [
            'destination_id' => $destinationId,
            'name' => 'Kasbah Stay',
            'description' => 'Boutique hotel above the bay.',
            'address' => 'Kasbah',
            'price' => 1200,
            'stars' => 4.5,
            'amenities' => ['wifi', 'breakfast'],
            'image_url' => 'https://example.com/hotel.jpg',
        ])->assertCreated();

        $hotelResponse
            ->assertJsonPath('data.name', 'Kasbah Stay')
            ->assertJsonPath('data.image_url', 'https://example.com/hotel.jpg')
            ->assertJsonPath('data.amenities.0', 'wifi');

        $restaurantResponse = $this->postJson('/api/admin/restaurants', [
            'destination_id' => $destinationId,
            'name' => 'Bay Table',
            'description' => 'Seafood and northern Moroccan dishes.',
            'location' => 'Marina',
            'price_range' => '$$',
            'cuisine_type' => 'Moroccan',
            'opening_hours' => '10:00-23:00',
            'image_url' => 'https://example.com/restaurant.jpg',
        ])->assertCreated();

        $restaurantResponse
            ->assertJsonPath('data.name', 'Bay Table')
            ->assertJsonPath('data.image_url', 'https://example.com/restaurant.jpg');

        $activityResponse = $this->postJson('/api/admin/activities', [
            'destination_id' => $destinationId,
            'title' => 'Kasbah Photography Walk',
            'description' => 'Golden-hour walking route.',
            'category' => 'Culture',
            'duration_minutes' => 120,
            'image_url' => 'https://example.com/activity.jpg',
        ])->assertCreated();

        $activityResponse
            ->assertJsonPath('data.title', 'Kasbah Photography Walk')
            ->assertJsonPath('data.image_url', 'https://example.com/activity.jpg');

        $blogResponse = $this->postJson('/api/admin/blogs', [
            'title' => 'Tangier Weekend Guide',
            'content' => 'A polished weekend guide to Tangier.',
            'excerpt' => 'How to spend a weekend in Tangier.',
            'status' => 'published',
            'image_url' => 'https://example.com/blog.jpg',
        ])->assertCreated();

        $blogResponse
            ->assertJsonPath('data.title', 'Tangier Weekend Guide')
            ->assertJsonPath('data.author_id', $admin->id)
            ->assertJsonPath('data.image_url', 'https://example.com/blog.jpg');

        $this->assertDatabaseHas('hotels', [
            'name' => json_encode(['en' => 'Kasbah Stay'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('restaurants', ['name' => 'Bay Table', 'status' => 'active']);
        $this->assertDatabaseHas('activities', ['title' => 'Kasbah Photography Walk']);
        $this->assertDatabaseHas('blogs', ['title' => 'Tangier Weekend Guide', 'author_id' => $admin->id]);
    }

    public function test_admin_can_update_and_delete_resources_without_missing_method_errors(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $destination = Destination::create([
            'name' => 'Agadir',
            'description' => 'Ocean-facing city.',
            'region' => 'Souss-Massa',
            'latitude' => 30.4278,
            'longitude' => -9.5981,
            'image_urls' => [],
        ]);
        $hotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Beach Stay',
            'description' => 'Seaside hotel.',
            'address' => 'Corniche',
            'image_urls' => [],
        ]);
        $restaurant = Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Beach Table',
            'description' => 'Fresh fish and salads.',
            'location' => 'Corniche',
            'price_range' => '$$',
            'cuisine_type' => 'Seafood',
            'opening_hours' => '09:00-22:00',
            'image_urls' => [],
        ]);
        $activity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Surf Lesson',
            'description' => 'Introductory session.',
        ]);
        $blog = Blog::create([
            'author_id' => User::factory()->create(['role' => 'admin'])->id,
            'title' => 'Agadir Guide',
            'content' => 'Guide content.',
            'status' => 'draft',
        ]);

        $this->getJson("/api/admin/destinations/{$destination->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $destination->id);

        $this->getJson("/api/admin/hotels/{$hotel->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $hotel->id);

        $this->getJson("/api/admin/restaurants/{$restaurant->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $restaurant->id);

        $this->getJson("/api/admin/activities/{$activity->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $activity->id);

        $this->getJson("/api/admin/blogs/{$blog->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $blog->id);

        $this->putJson("/api/admin/hotels/{$hotel->id}", ['status' => 'pending'])
            ->assertOk()
            ->assertJsonPath('data.status', 'pending');

        $this->putJson("/api/admin/restaurants/{$restaurant->id}", ['status' => 'pending'])
            ->assertOk()
            ->assertJsonPath('data.status', 'pending');

        $this->putJson("/api/admin/activities/{$activity->id}", ['status' => 'inactive'])
            ->assertOk()
            ->assertJsonPath('data.status', 'inactive');

        $this->putJson("/api/admin/blogs/{$blog->id}", ['status' => 'published'])
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        $this->deleteJson("/api/admin/hotels/{$hotel->id}")->assertNoContent();
        $this->deleteJson("/api/admin/restaurants/{$restaurant->id}")->assertNoContent();
        $this->deleteJson("/api/admin/activities/{$activity->id}")->assertNoContent();
        $this->deleteJson("/api/admin/blogs/{$blog->id}")->assertNoContent();
    }

    public function test_admin_blog_content_is_sanitized_on_create_and_update(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $response = $this->postJson('/api/admin/blogs', [
            'title' => 'Safe Editorial Guide',
            'content' => '<h2 onclick="alert(1)">Safe heading</h2><script>alert(1)</script><p><a href="javascript:alert(1)" style="color:red">Bad link</a><a href="https://freewings.ma" target="_blank">Good link</a></p>',
            'status' => 'published',
        ])->assertCreated();

        $content = $response->json('data.content');
        $this->assertStringContainsString('<h2>Safe heading</h2>', $content);
        $this->assertStringNotContainsString('<script', $content);
        $this->assertStringNotContainsString('onclick', $content);
        $this->assertStringNotContainsString('javascript:', $content);
        $this->assertStringNotContainsString('style=', $content);
        $this->assertStringContainsString('href="https://freewings.ma"', $content);
        $this->assertStringContainsString('rel="noopener noreferrer"', $content);

        $blogId = $response->json('data.id');
        $update = $this->putJson("/api/admin/blogs/{$blogId}", [
            'content' => '<p>Updated <img src="javascript:alert(1)" onerror="alert(1)" alt="bad"><img src="https://example.com/image.jpg" alt="good"></p>',
        ])->assertOk();

        $updatedContent = $update->json('data.content');
        $this->assertStringNotContainsString('javascript:', $updatedContent);
        $this->assertStringNotContainsString('onerror', $updatedContent);
        $this->assertStringContainsString('src="https://example.com/image.jpg"', $updatedContent);
        $this->assertStringContainsString('loading="lazy"', $updatedContent);
        $this->assertStringContainsString('decoding="async"', $updatedContent);
    }
}
