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

class FavoriteTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_favorite_existing_supported_resource(): void
    {
        $user = User::factory()->create();
        $destination = Destination::create([
            'name' => 'Essaouira',
            'description' => 'Atlantic breezes, ramparts, and a relaxed medina.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5085,
            'longitude' => -9.7595,
            'image_urls' => [],
        ]);

        Sanctum::actingAs($user);

        $response = $this->postJson('/api/user/profile/favorites', [
            'favorable_id' => $destination->id,
            'favorable_type' => Destination::class,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.favorable.id', $destination->id)
            ->assertJsonPath('data.favorable.image_urls', []);

        $this->assertDatabaseHas('favorites', [
            'user_id' => $user->id,
            'favorable_id' => $destination->id,
            'favorable_type' => Destination::class,
        ]);

        $this->getJson('/api/user/profile/favorites')
            ->assertOk()
            ->assertJsonPath('data.0.id', $response->json('data.id'))
            ->assertJsonPath('data.0.favorable.id', $destination->id);
    }

    public function test_favoriting_same_resource_is_idempotent(): void
    {
        $user = User::factory()->create();
        $destination = Destination::create([
            'name' => 'Chefchaouen',
            'description' => 'Blue lanes, mountain air, and slow medina mornings.',
            'region' => 'Tanger-Tetouan-Al Hoceima',
            'latitude' => 35.1688,
            'longitude' => -5.2636,
            'image_urls' => [],
        ]);

        Sanctum::actingAs($user);

        $payload = [
            'favorable_id' => $destination->id,
            'favorable_type' => Destination::class,
        ];

        $first = $this->postJson('/api/user/profile/favorites', $payload)->assertCreated();
        $second = $this->postJson('/api/user/profile/favorites', $payload)->assertCreated();

        $this->assertSame($first->json('data.id'), $second->json('data.id'));
        $this->assertDatabaseCount('favorites', 1);
    }

    public function test_user_cannot_remove_another_users_favorite(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $destination = Destination::create([
            'name' => 'Dakhla',
            'description' => 'Lagoon wind, desert edges, and Atlantic space.',
            'region' => 'Dakhla-Oued Ed-Dahab',
            'latitude' => 23.6848,
            'longitude' => -15.9579,
            'image_urls' => [],
        ]);

        Sanctum::actingAs($owner);

        $favoriteId = $this->postJson('/api/user/profile/favorites', [
            'favorable_id' => $destination->id,
            'favorable_type' => Destination::class,
        ])->assertCreated()->json('data.id');

        Sanctum::actingAs($otherUser);

        $this->deleteJson("/api/user/profile/favorites/{$favoriteId}")->assertNotFound();

        $this->assertDatabaseHas('favorites', [
            'id' => $favoriteId,
            'user_id' => $owner->id,
        ]);
    }

    public function test_user_cannot_favorite_unknown_resource_type(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/user/profile/favorites', [
            'favorable_id' => (string) str()->uuid(),
            'favorable_type' => 'App\\Models\\AdminSecret',
        ])->assertUnprocessable();
    }

    public function test_user_cannot_favorite_missing_resource(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/user/profile/favorites', [
            'favorable_id' => (string) str()->uuid(),
            'favorable_type' => Destination::class,
        ])->assertNotFound();
    }

    public function test_user_cannot_favorite_hidden_unavailable_or_unpublished_inventory(): void
    {
        $user = User::factory()->create();
        $author = User::factory()->create();
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Hidden Favorite Guides',
            'professional_type' => 'guide',
        ]);
        $destination = Destination::create([
            'name' => 'Hidden Favorite Coast',
            'description' => 'Fixture for favorite visibility.',
            'region' => 'Souss-Massa',
            'latitude' => 30.4278,
            'longitude' => -9.5981,
            'image_urls' => [],
        ]);

        $hiddenHotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Pending Favorite Riad',
            'description' => 'Not public.',
            'address' => 'Medina',
            'status' => 'pending',
        ]);
        $hiddenActivity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Inactive Favorite Workshop',
            'description' => 'Paused.',
            'status' => 'inactive',
        ]);
        $pendingTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Pending Favorite Tour',
            'description' => 'Not approved.',
            'duration' => 1,
            'price' => 200,
            'status' => 'pending',
            'is_available' => true,
        ]);
        $unavailableTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Unavailable Favorite Tour',
            'description' => 'Paused.',
            'duration' => 1,
            'price' => 200,
            'status' => 'active',
            'is_available' => false,
        ]);
        $hiddenRestaurant = Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Rejected Favorite Table',
            'description' => 'Not public.',
            'location' => 'Port',
            'price_range' => '$$',
            'cuisine_type' => 'Seafood',
            'opening_hours' => '12:00',
            'status' => 'rejected',
        ]);
        $draftBlog = Blog::create([
            'author_id' => $author->id,
            'title' => 'Draft Favorite Guide',
            'slug' => 'draft-favorite-guide',
            'content' => 'Internal notes.',
            'status' => 'draft',
        ]);
        $futureBlog = Blog::create([
            'author_id' => $author->id,
            'title' => 'Future Favorite Guide',
            'slug' => 'future-favorite-guide',
            'content' => 'Scheduled notes.',
            'status' => 'published',
            'publish_date' => now()->addDay(),
        ]);

        Sanctum::actingAs($user);

        foreach ([
            [Hotel::class, $hiddenHotel->id],
            [Activity::class, $hiddenActivity->id],
            [Tour::class, $pendingTour->id],
            [Tour::class, $unavailableTour->id],
            [Restaurant::class, $hiddenRestaurant->id],
            [Blog::class, $draftBlog->id],
            [Blog::class, $futureBlog->id],
        ] as [$type, $id]) {
            $this->postJson('/api/user/profile/favorites', [
                'favorable_id' => $id,
                'favorable_type' => $type,
            ])
                ->assertNotFound()
                ->assertJsonPath('message', 'Favorite target not found');
        }

        $this->assertDatabaseCount('favorites', 0);
    }

    public function test_favorites_list_hides_targets_that_become_non_public_after_saving(): void
    {
        $user = User::factory()->create();
        $author = User::factory()->create();
        $professionalUser = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $professionalUser->id,
            'company_name' => 'Visible Favorite Guides',
            'professional_type' => 'guide',
        ]);
        $destination = Destination::create([
            'name' => 'Visible Favorite Valley',
            'description' => 'Fixture for favorites that later leave public inventory.',
            'region' => 'High Atlas',
            'latitude' => 31.059,
            'longitude' => -7.916,
            'image_urls' => [],
        ]);
        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Visible Favorite Trek',
            'description' => 'Public now, hidden later.',
            'duration' => 1,
            'price' => 250,
            'status' => 'active',
            'is_available' => true,
        ]);
        $blog = Blog::create([
            'author_id' => $author->id,
            'title' => 'Visible Favorite Guide',
            'slug' => 'visible-favorite-guide',
            'content' => 'Published notes.',
            'status' => 'published',
            'publish_date' => now()->subDay(),
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/user/profile/favorites', [
            'favorable_id' => $tour->id,
            'favorable_type' => Tour::class,
        ])->assertCreated();
        $this->postJson('/api/user/profile/favorites', [
            'favorable_id' => $blog->id,
            'favorable_type' => Blog::class,
        ])->assertCreated();

        $this->assertDatabaseCount('favorites', 2);

        $tour->update(['is_available' => false]);
        $blog->update(['status' => 'draft']);

        $this->getJson('/api/user/profile/favorites')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonMissing(['title' => 'Visible Favorite Trek'])
            ->assertJsonMissing(['title' => 'Visible Favorite Guide']);

        $this->assertDatabaseCount('favorites', 2);
    }
}
