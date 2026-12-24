<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Professional;
use App\Models\Restaurant;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_unified_search_returns_all_supported_result_groups(): void
    {
        [$destination, $professional] = $this->catalogFixture();

        Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Atlas Boutique Hotel',
            'description' => 'Atlas-inspired stay.',
            'address' => 'Center',
            'image_urls' => ['https://example.com/hotel.jpg'],
        ]);

        Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Atlas Kitchen',
            'description' => 'Mountain ingredients and Moroccan technique.',
            'location' => 'Medina',
            'price_range' => '$$',
            'cuisine_type' => 'Atlas Moroccan',
            'opening_hours' => '09:00-22:00',
            'image_urls' => ['https://example.com/restaurant.jpg'],
        ]);

        Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Atlas Valley Tour',
            'description' => 'Guided mountain route.',
            'duration' => 1,
            'price' => 300,
            'image_urls' => ['https://example.com/tour.jpg'],
        ]);

        Activity::create([
            'destination_id' => $destination->id,
            'title' => 'Atlas Pottery Session',
            'description' => 'Hands-on studio workshop.',
            'category' => 'Craft',
            'image_urls' => ['https://example.com/activity.jpg'],
        ]);

        $response = $this->getJson('/api/search?q=Atlas')
            ->assertOk()
            ->assertJsonPath('query', 'Atlas')
            ->assertJsonPath('limit', 8);

        $response
            ->assertJsonPath('results.destinations.0.name', 'Atlas City')
            ->assertJsonPath('results.destinations.0.image_url', 'https://example.com/destination.jpg')
            ->assertJsonPath('results.hotels.0.name', 'Atlas Boutique Hotel')
            ->assertJsonPath('results.hotels.0.image_url', 'https://example.com/hotel.jpg')
            ->assertJsonPath('results.restaurants.0.name', 'Atlas Kitchen')
            ->assertJsonPath('results.tours.0.title', 'Atlas Valley Tour')
            ->assertJsonPath('results.activities.0.title', 'Atlas Pottery Session');
    }

    public function test_unified_search_can_filter_by_restaurants(): void
    {
        [$destination] = $this->catalogFixture();

        Restaurant::create([
            'destination_id' => $destination->id,
            'name' => 'Saffron Table',
            'description' => 'Regional restaurant.',
            'location' => 'Kasbah',
            'price_range' => '$$',
            'cuisine_type' => 'Moroccan',
            'opening_hours' => '09:00-22:00',
            'image_urls' => [],
        ]);

        $this->getJson('/api/search?q=Saffron&type=restaurants')
            ->assertOk()
            ->assertJsonPath('results.restaurants.0.name', 'Saffron Table')
            ->assertJsonMissingPath('results.hotels');
    }

    public function test_unified_search_rejects_unknown_type(): void
    {
        $this->getJson('/api/search?q=Atlas&type=unknown')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Validation failed');
    }

    public function test_unified_search_validates_query_and_limit(): void
    {
        $this->getJson('/api/search?q=A')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Validation failed');

        $this->getJson('/api/search?q=%20%20')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Validation failed');

        $this->getJson('/api/search?q=Atlas&limit=99')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Validation failed');
    }

    public function test_unified_search_respects_limit_and_public_status(): void
    {
        [$destination, $professional] = $this->catalogFixture();

        foreach (range(1, 3) as $index) {
            Tour::create([
                'destination_id' => $destination->id,
                'professional_id' => $professional->id,
                'title' => "Atlas Tour {$index}",
                'description' => 'Guided Atlas route.',
                'duration' => 1,
                'price' => 300,
                'status' => 'active',
            ]);
        }

        Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Atlas Draft Tour',
            'description' => 'This should stay out of public search.',
            'duration' => 1,
            'price' => 300,
            'status' => 'pending',
        ]);

        $this->getJson('/api/search?q=Atlas&type=tours&limit=2')
            ->assertOk()
            ->assertJsonPath('limit', 2)
            ->assertJsonCount(2, 'results.tours')
            ->assertJsonMissingPath('results.tours.2')
            ->assertJsonMissing(['title' => 'Atlas Draft Tour']);
    }

    private function catalogFixture(): array
    {
        $user = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $user->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
        ]);

        $destination = Destination::create([
            'name' => 'Atlas City',
            'description' => 'Atlas mountain gateway.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'highlights' => 'Atlas views',
            'image_urls' => ['https://example.com/destination.jpg'],
        ]);

        return [$destination, $professional];
    }
}
