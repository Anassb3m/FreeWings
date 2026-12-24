<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Blog;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Professional;
use App\Models\Restaurant;
use App\Models\Review;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicApiResourceContractTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_index_resources_have_frontend_safe_shape(): void
    {
        $user = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $user->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
            'license_number' => 'PRIVATE-LICENSE',
            'verification_document' => 'professional-docs/private.pdf',
        ]);
        $destination = Destination::create([
            'name' => 'Marrakech',
            'slug' => 'marrakech',
            'description' => 'Markets, gardens, and historic courtyards.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'image_urls' => ['https://example.com/marrakech.jpg'],
        ]);
        Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Riad Contract',
            'description' => 'A quiet riad near the medina.',
            'address' => 'Medina',
            'image_urls' => ['https://example.com/riad.jpg'],
        ]);
        Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Table Contract',
            'description' => 'Modern Moroccan table.',
            'location' => 'Gueliz',
            'price_range' => '$$',
            'cuisine_type' => 'Moroccan',
            'opening_hours' => '09:00',
            'image_urls' => ['https://example.com/table.jpg'],
        ]);
        $activity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Garden Workshop',
            'description' => 'Hands-on local craft experience.',
            'category' => 'Culture',
            'duration_minutes' => 90,
            'price' => 120,
            'image_urls' => ['https://example.com/activity.jpg'],
        ]);
        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Medina Walk',
            'description' => 'A guided walk through the old medina.',
            'duration' => 1,
            'price' => 250,
            'image_urls' => ['https://example.com/tour.jpg'],
        ]);
        $pendingTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Hidden Medina Walk',
            'description' => 'A pending tour whose reviews must not be public social proof.',
            'duration' => 1,
            'price' => 250,
            'status' => 'pending',
            'is_available' => true,
        ]);
        Review::create([
            'user_id' => $user->id,
            'reviewable_id' => $tour->id,
            'reviewable_type' => Tour::class,
            'rating' => 5,
            'content' => 'A thoughtful public review that should be featured on the homepage.',
        ]);
        Review::create([
            'user_id' => $user->id,
            'reviewable_id' => $pendingTour->id,
            'reviewable_type' => Tour::class,
            'rating' => 5,
            'content' => 'A high-rated hidden review that must not be featured on the homepage.',
        ]);
        Review::create([
            'user_id' => $user->id,
            'reviewable_id' => $destination->id,
            'reviewable_type' => Destination::class,
            'rating' => 2,
            'content' => 'This low-rated review should not be used as homepage social proof.',
        ]);
        Blog::create([
            'author_id' => $user->id,
            'title' => 'Marrakech Guide',
            'slug' => 'marrakech-guide',
            'content' => 'A practical guide to Marrakech.',
            'excerpt' => 'A practical guide.',
            'status' => 'published',
            'image_urls' => ['https://example.com/blog.jpg'],
        ]);

        $this->assertCatalogShape('/api/destinations', 'Marrakech', 'https://example.com/marrakech.jpg');
        $this->getJson('/api/destinations/featured?limit=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Marrakech')
            ->assertJsonPath('data.0.image_url', 'https://example.com/marrakech.jpg')
            ->assertJsonPath('data.0.reviews_count', 1)
            ->assertJsonMissingPath('data.data');

        $this->getJson('/api/destinations/featured?limit=99')
            ->assertStatus(422);

        $this->assertCatalogShape('/api/hotels', 'Riad Contract', 'https://example.com/riad.jpg');
        $this->assertCatalogShape('/api/restaurants', 'Table Contract', 'https://example.com/table.jpg');
        $this->assertCatalogShape('/api/activities', 'Garden Workshop', 'https://example.com/activity.jpg', 'title');
        $this->getJson("/api/activities/{$activity->id}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Garden Workshop')
            ->assertJsonPath('data.image_url', 'https://example.com/activity.jpg')
            ->assertJsonPath('data.destination.id', $destination->id);
        $this->assertCatalogShape('/api/tours', 'Medina Walk', 'https://example.com/tour.jpg', 'title');
        $tourResponse = $this->getJson('/api/tours')->assertOk();
        $publicProfessional = $tourResponse->json('data.0.professional');
        $this->assertIsArray($publicProfessional);
        $this->assertArrayNotHasKey('license_number', $publicProfessional);
        $this->assertArrayNotHasKey('verification_document', $publicProfessional);

        $tour->update(['is_featured' => true, 'is_available' => true]);
        $this->getJson('/api/tours/featured?limit=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Medina Walk')
            ->assertJsonPath('data.0.image_url', 'https://example.com/tour.jpg')
            ->assertJsonPath('data.0.professional.company_name', 'Atlas Guides')
            ->assertJsonMissingPath('data.data');

        $this->getJson('/api/tours/featured?limit=99')
            ->assertStatus(422);

        $this->assertCatalogShape('/api/blogs', 'Marrakech Guide', 'https://example.com/blog.jpg', 'title');
        $this->assertCatalogShape('/api/blogs/latest', 'Marrakech Guide', 'https://example.com/blog.jpg', 'title');

        $this->getJson('/api/reviews/featured')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.user_name', $user->name)
            ->assertJsonPath('data.0.reviewable.title', 'Medina Walk')
            ->assertJsonPath('data.0.comment', 'A thoughtful public review that should be featured on the homepage.')
            ->assertJsonMissingPath('data.0.reviewable.professional_id')
            ->assertJsonMissingPath('data.0.reviewable.status')
            ->assertJsonMissing(['comment' => 'A high-rated hidden review that must not be featured on the homepage.']);

        $this->getJson("/api/destinations/{$destination->id}/reviews")
            ->assertOk()
            ->assertJsonPath('data.0.user_name', $user->name)
            ->assertJsonPath('data.0.reviewable_type', Destination::class)
            ->assertJsonPath('data.0.comment', 'This low-rated review should not be used as homepage social proof.')
            ->assertJsonMissingPath('0.content');

        $this->getJson("/api/tours/{$tour->id}/reviews")
            ->assertOk()
            ->assertJsonPath('data.0.user_name', $user->name)
            ->assertJsonPath('data.0.reviewable_type', Tour::class)
            ->assertJsonPath('data.0.comment', 'A thoughtful public review that should be featured on the homepage.')
            ->assertJsonMissingPath('0.content');
    }

    public function test_catalog_indexes_support_search_and_bounded_page_sizes(): void
    {
        $user = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $user->id,
            'company_name' => 'Atlas Operators',
            'professional_type' => 'guide',
        ]);
        $atlas = Destination::create([
            'name' => 'Atlas Mountains',
            'slug' => 'atlas-mountains',
            'description' => 'High passes and Berber villages.',
            'region' => 'High Atlas',
            'latitude' => 31.059,
            'longitude' => -7.916,
            'image_urls' => ['https://example.com/atlas.jpg'],
        ]);
        $coast = Destination::create([
            'name' => 'Atlantic Coast',
            'slug' => 'atlantic-coast',
            'description' => 'Surf towns and seafood ports.',
            'region' => 'Souss-Massa',
            'latitude' => 30.427,
            'longitude' => -9.598,
            'image_urls' => ['https://example.com/coast.jpg'],
        ]);

        Hotel::create([
            'destination_id' => $atlas->id,
            'name' => 'Kasbah Light',
            'description' => 'Stone lodge near mountain trails.',
            'address' => 'Imlil',
        ]);
        Hotel::create([
            'destination_id' => $coast->id,
            'name' => 'Harbor Stay',
            'description' => 'Coastal rooms near the marina.',
            'address' => 'Agadir',
        ]);
        Restaurant::create([
            'destination_id' => $atlas->id,
            'name' => 'Saffron Terrace',
            'description' => 'Mountain herb tasting menu.',
            'location' => 'Asni',
            'price_range' => '$$',
            'cuisine_type' => 'Amazigh',
            'opening_hours' => '12:00',
        ]);
        Restaurant::create([
            'destination_id' => $coast->id,
            'name' => 'Marina Table',
            'description' => 'Seafood plates by the port.',
            'location' => 'Agadir',
            'price_range' => '$$',
            'cuisine_type' => 'Seafood',
            'opening_hours' => '12:00',
        ]);
        Tour::create([
            'destination_id' => $atlas->id,
            'professional_id' => $professional->id,
            'title' => 'Summit Dawn Trek',
            'description' => 'A guided climb above the valleys.',
            'duration' => 2,
            'price' => 900,
            'meeting_point' => 'Imlil trailhead',
        ]);
        Tour::create([
            'destination_id' => $coast->id,
            'professional_id' => $professional->id,
            'title' => 'Surf Coast Day',
            'description' => 'A relaxed day on Atlantic beaches.',
            'duration' => 1,
            'price' => 500,
            'meeting_point' => 'Agadir marina',
        ]);
        Activity::create([
            'destination_id' => $atlas->id,
            'title' => 'Atlas Clay Studio',
            'description' => 'A hands-on pottery session with mountain artisans.',
            'category' => 'Culture',
            'status' => 'active',
        ]);
        Activity::create([
            'destination_id' => $coast->id,
            'title' => 'Coastal Cooking Table',
            'description' => 'A culinary session near the harbor.',
            'category' => 'Culinary',
            'status' => 'active',
        ]);

        $this->getJson('/api/destinations?search=Atlas&per_page=1')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Atlas Mountains');

        $this->getJson('/api/hotels?search=Kasbah&per_page=1')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Kasbah Light');

        $this->getJson('/api/restaurants?search=Amazigh&per_page=1')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Saffron Terrace');

        $this->getJson('/api/tours?search=trailhead&per_page=1')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Summit Dawn Trek');

        $this->getJson('/api/activities?q=pottery&type=Culture&per_page=1')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Atlas Clay Studio');

        foreach (['destinations', 'hotels', 'restaurants', 'tours', 'activities'] as $resource) {
            $this->getJson("/api/{$resource}?per_page=500")
                ->assertStatus(422)
                ->assertJsonValidationErrors(['per_page']);
        }
    }

    public function test_featured_destinations_prioritize_active_marketplace_depth(): void
    {
        $professional = Professional::factory()->create(['verification_status' => 'verified']);
        $rich = Destination::create([
            'name' => 'Deep Marketplace Destination',
            'slug' => 'deep-marketplace-destination',
            'description' => 'A destination with enough active supply to convert travelers.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.62,
            'longitude' => -7.99,
            'image_urls' => ['https://example.com/deep.jpg'],
        ]);
        $thin = Destination::create([
            'name' => 'Thin Marketplace Destination',
            'slug' => 'thin-marketplace-destination',
            'description' => 'A destination with hidden supply.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5,
            'longitude' => -8.1,
            'image_urls' => ['https://example.com/thin.jpg'],
        ]);

        Hotel::create([
            'destination_id' => $rich->id,
            'name' => 'Visible Riad',
            'description' => 'Publicly bookable stay.',
            'address' => 'Medina',
            'status' => 'active',
        ]);
        Restaurant::create([
            'destination_id' => $rich->id,
            'name' => 'Visible Table',
            'description' => 'Publicly bookable table.',
            'location' => 'Medina',
            'price_range' => '$$',
            'cuisine_type' => 'Moroccan',
            'opening_hours' => '12:00',
            'status' => 'active',
        ]);
        Tour::create([
            'destination_id' => $rich->id,
            'professional_id' => $professional->id,
            'title' => 'Visible Tour',
            'description' => 'Publicly bookable route.',
            'duration' => 1,
            'price' => 300,
            'capacity' => 8,
            'status' => 'active',
            'is_available' => true,
        ]);
        Activity::create([
            'destination_id' => $rich->id,
            'title' => 'Visible Workshop',
            'description' => 'Publicly bookable workshop.',
            'status' => 'active',
        ]);
        Hotel::create([
            'destination_id' => $thin->id,
            'name' => 'Hidden Riad',
            'description' => 'Not public.',
            'address' => 'Private',
            'status' => 'pending',
        ]);
        Tour::create([
            'destination_id' => $thin->id,
            'professional_id' => $professional->id,
            'title' => 'Hidden Tour',
            'description' => 'Not available.',
            'duration' => 1,
            'price' => 300,
            'capacity' => 8,
            'status' => 'active',
            'is_available' => false,
        ]);

        $this->getJson('/api/destinations/featured?limit=2')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Deep Marketplace Destination')
            ->assertJsonPath('data.0.image_url', 'https://example.com/deep.jpg')
            ->assertJsonPath('data.1.name', 'Thin Marketplace Destination');
    }

    public function test_public_catalogs_hide_unapproved_unavailable_and_unpublished_content(): void
    {
        $user = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $user->id,
            'company_name' => 'Atlas Privacy Guides',
            'professional_type' => 'guide',
        ]);
        $destination = Destination::create([
            'name' => 'Essaouira',
            'slug' => 'essaouira',
            'description' => 'Wind, surf, and fortified ocean walls.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.5085,
            'longitude' => -9.7595,
            'image_urls' => [],
            'activities' => ['Wind surfing', 'Medina workshops'],
        ]);

        $activeHotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Visible Riad',
            'description' => 'Ready for travelers.',
            'address' => 'Medina',
            'status' => 'active',
        ]);
        $hiddenHotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Pending Riad',
            'description' => 'Not approved.',
            'address' => 'Medina',
            'status' => 'pending',
        ]);

        $activeRestaurant = Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Visible Table',
            'description' => 'Ready for diners.',
            'location' => 'Port',
            'price_range' => '$$',
            'cuisine_type' => 'Seafood',
            'opening_hours' => '12:00',
            'status' => 'active',
        ]);
        $hiddenRestaurant = Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Rejected Table',
            'description' => 'Not public.',
            'location' => 'Port',
            'price_range' => '$$',
            'cuisine_type' => 'Seafood',
            'opening_hours' => '12:00',
            'status' => 'rejected',
        ]);

        $activeTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Visible Surf Tour',
            'description' => 'Ready for booking.',
            'duration' => 1,
            'price' => 350,
            'meeting_point' => 'Beach gate',
            'status' => 'active',
            'is_available' => true,
            'is_featured' => true,
        ]);
        $pendingTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Pending Surf Tour',
            'description' => 'Not approved.',
            'duration' => 1,
            'price' => 350,
            'meeting_point' => 'Beach gate',
            'status' => 'pending',
            'is_available' => true,
            'is_featured' => true,
        ]);
        $unavailableTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Unavailable Surf Tour',
            'description' => 'Approved but paused.',
            'duration' => 1,
            'price' => 350,
            'meeting_point' => 'Beach gate',
            'status' => 'active',
            'is_available' => false,
            'is_featured' => true,
        ]);

        $activeActivity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Visible Calligraphy',
            'description' => 'Ready for guests.',
            'status' => 'active',
            'image_urls' => ['https://example.com/calligraphy.jpg'],
        ]);
        $hiddenActivity = Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Inactive Calligraphy',
            'description' => 'Paused.',
            'status' => 'inactive',
        ]);

        $publishedBlog = Blog::create([
            'author_id' => $user->id,
            'title' => 'Visible Essaouira Guide',
            'slug' => 'visible-essaouira-guide',
            'content' => 'Published travel notes.',
            'status' => 'published',
            'publish_date' => now()->subDay(),
        ]);
        $draftBlog = Blog::create([
            'author_id' => $user->id,
            'title' => 'Draft Essaouira Guide',
            'slug' => 'draft-essaouira-guide',
            'content' => 'Internal editorial draft.',
            'status' => 'draft',
        ]);
        $futureBlog = Blog::create([
            'author_id' => $user->id,
            'title' => 'Future Essaouira Guide',
            'slug' => 'future-essaouira-guide',
            'content' => 'Scheduled for later.',
            'status' => 'published',
            'publish_date' => now()->addDay(),
        ]);

        $this->assertPublicIndexContainsOnly('/api/hotels', 'name', 'Visible Riad', ['Pending Riad']);
        $this->assertPublicIndexContainsOnly('/api/restaurants', 'name', 'Visible Table', ['Rejected Table']);
        $this->assertPublicIndexContainsOnly('/api/tours', 'title', 'Visible Surf Tour', ['Pending Surf Tour', 'Unavailable Surf Tour']);
        $this->assertPublicIndexContainsOnly('/api/activities', 'title', 'Visible Calligraphy', ['Inactive Calligraphy']);
        $this->assertPublicIndexContainsOnly('/api/blogs', 'title', 'Visible Essaouira Guide', ['Draft Essaouira Guide', 'Future Essaouira Guide']);
        $this->assertPublicIndexContainsOnly('/api/blogs?status=draft', 'title', 'Visible Essaouira Guide', ['Draft Essaouira Guide']);
        $this->assertPublicIndexContainsOnly('/api/activities?status=inactive', 'title', 'Visible Calligraphy', ['Inactive Calligraphy']);
        $this->assertPublicIndexContainsOnly('/api/search?q=Surf&type=tours', 'title', 'Visible Surf Tour', ['Pending Surf Tour', 'Unavailable Surf Tour'], 'results.tours');

        $this->getJson("/api/destinations/{$destination->id}")
            ->assertOk()
            ->assertJsonPath('data.hotels.0.name', 'Visible Riad')
            ->assertJsonPath('data.restaurants.0.name', 'Visible Table')
            ->assertJsonPath('data.tours.0.title', 'Visible Surf Tour')
            ->assertJsonPath('data.activities.0.title', 'Visible Calligraphy')
            ->assertJsonPath('data.activities.0.image_url', 'https://example.com/calligraphy.jpg')
            ->assertJsonPath('data.activity_highlights.0', 'Wind surfing')
            ->assertJsonMissing(['name' => 'Pending Riad'])
            ->assertJsonMissing(['name' => 'Rejected Table'])
            ->assertJsonMissing(['title' => 'Pending Surf Tour'])
            ->assertJsonMissing(['title' => 'Unavailable Surf Tour'])
            ->assertJsonMissing(['title' => 'Inactive Calligraphy']);

        $this->getJson("/api/hotels/{$activeHotel->id}")->assertOk();
        $this->getJson("/api/restaurants/{$activeRestaurant->id}")->assertOk();
        $this->getJson("/api/tours/{$activeTour->id}")->assertOk();
        $this->getJson("/api/activities/{$activeActivity->id}")->assertOk();
        $this->getJson("/api/blogs/{$publishedBlog->id}")->assertOk();
        $this->getJson("/api/blogs/{$publishedBlog->slug}")
            ->assertOk()
            ->assertJsonPath('data.id', $publishedBlog->id);

        $this->getJson("/api/hotels/{$hiddenHotel->id}")->assertNotFound();
        $this->getJson("/api/restaurants/{$hiddenRestaurant->id}")->assertNotFound();
        $this->getJson("/api/tours/{$pendingTour->id}")->assertNotFound();
        $this->getJson("/api/tours/{$unavailableTour->id}")->assertNotFound();
        $this->getJson("/api/activities/{$hiddenActivity->id}")->assertNotFound();
        $this->getJson("/api/blogs/{$draftBlog->id}")->assertNotFound();
        $this->getJson("/api/blogs/{$draftBlog->slug}")->assertNotFound();
        $this->getJson("/api/blogs/{$futureBlog->id}")->assertNotFound();

        $this->getJson('/api/tours/featured?limit=3')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Visible Surf Tour')
            ->assertJsonMissing(['title' => 'Pending Surf Tour'])
            ->assertJsonMissing(['title' => 'Unavailable Surf Tour']);
    }

    private function assertCatalogShape(string $endpoint, string $expectedName, string $expectedImage, string $titleField = 'name'): void
    {
        $response = $this->getJson($endpoint)->assertOk();
        $firstItem = $response->json('data.0');

        $this->assertSame($expectedName, $firstItem[$titleField]);
        $this->assertIsArray($firstItem['image_urls']);
        $this->assertSame($expectedImage, $firstItem['image_url']);
        $this->assertArrayHasKey('created_at', $firstItem);
        $this->assertArrayHasKey('updated_at', $firstItem);
    }

    private function assertPublicIndexContainsOnly(
        string $endpoint,
        string $field,
        string $visibleValue,
        array $hiddenValues,
        string $dataPath = 'data'
    ): void {
        $response = $this->getJson($endpoint)->assertOk();
        $values = collect($response->json($dataPath))->pluck($field)->all();

        $this->assertContains($visibleValue, $values);
        foreach ($hiddenValues as $hiddenValue) {
            $this->assertNotContains($hiddenValue, $values);
        }
    }
}
