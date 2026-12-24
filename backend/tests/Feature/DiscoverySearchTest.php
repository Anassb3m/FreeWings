<?php

namespace Tests\Feature;

use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DiscoverySearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_discovery_filters_inventory_by_bounding_box(): void
    {
        [$marrakech, $fes, $professional] = $this->geoFixture();

        Hotel::create([
            'destination_id' => $marrakech->id,
            'name' => 'Riad Medina Rouge',
            'description' => 'A riad inside Marrakech medina.',
            'address' => 'Derb Medina, Marrakech',
            'latitude' => 31.6269,
            'longitude' => -7.9891,
            'price' => 180,
            'status' => 'active',
        ]);

        Hotel::create([
            'destination_id' => $fes->id,
            'name' => 'Fes Palace Riad',
            'description' => 'A riad in Fes medina.',
            'address' => 'Fes Medina',
            'latitude' => 34.0638,
            'longitude' => -4.9767,
            'price' => 150,
            'status' => 'active',
        ]);

        Tour::create([
            'destination_id' => $marrakech->id,
            'professional_id' => $professional->id,
            'title' => 'Marrakech Medina Food Walk',
            'description' => 'A tour inside the old medina.',
            'duration' => 1,
            'price' => 45,
            'capacity' => 8,
            'meeting_point' => 'Jemaa el-Fnaa',
            'latitude' => 31.6258,
            'longitude' => -7.9891,
            'status' => 'active',
        ]);

        $this->getJson('/api/discovery?q=riad&bbox=-8.02,31.60,-7.94,31.66')
            ->assertOk()
            ->assertJsonPath('engine', 'database')
            ->assertJsonPath('bounds.west', -8.02)
            ->assertJsonPath('results.destinations.0.name', 'Marrakech')
            ->assertJsonPath('results.hotels.0.name', 'Riad Medina Rouge')
            ->assertJsonMissing(['name' => 'Fes Palace Riad']);
    }

    public function test_discovery_can_return_map_ready_tours_inside_bounds(): void
    {
        [$marrakech, , $professional] = $this->geoFixture();

        Tour::create([
            'destination_id' => $marrakech->id,
            'professional_id' => $professional->id,
            'title' => 'Medina Rooftop Route',
            'description' => 'Rooftops and artisan lanes.',
            'duration' => 1,
            'price' => 70,
            'capacity' => 10,
            'meeting_point' => 'Koutoubia Mosque',
            'latitude' => 31.6242,
            'longitude' => -7.9936,
            'status' => 'active',
            'is_available' => true,
        ]);

        $this->getJson('/api/discovery?types=tours&bbox=-8.02,31.60,-7.94,31.66&center_lat=31.6295&center_lng=-7.9811')
            ->assertOk()
            ->assertJsonMissingPath('results.hotels')
            ->assertJsonPath('results.tours.0.title', 'Medina Rooftop Route')
            ->assertJsonPath('results.tours.0.latitude', 31.6242)
            ->assertJsonPath('summary.tours', 1);
    }

    public function test_discovery_filters_by_price_and_model_rating(): void
    {
        [$marrakech, , $professional] = $this->geoFixture();

        Hotel::create([
            'destination_id' => $marrakech->id,
            'name' => 'Budget Medina Stay',
            'description' => 'A simple riad close to the souks.',
            'address' => 'Marrakech Medina',
            'latitude' => 31.6274,
            'longitude' => -7.9886,
            'price' => 95,
            'stars' => 4.8,
            'status' => 'active',
        ]);

        Hotel::create([
            'destination_id' => $marrakech->id,
            'name' => 'Luxury Medina Palace',
            'description' => 'A premium riad close to the souks.',
            'address' => 'Marrakech Medina',
            'latitude' => 31.6281,
            'longitude' => -7.9892,
            'price' => 420,
            'stars' => 4.9,
            'status' => 'active',
        ]);

        Tour::create([
            'destination_id' => $marrakech->id,
            'professional_id' => $professional->id,
            'title' => 'Affordable Medina Craft Walk',
            'description' => 'A well-rated artisan route.',
            'duration' => 1,
            'price' => 55,
            'rating' => 4.7,
            'capacity' => 12,
            'meeting_point' => 'Bab Laksour',
            'latitude' => 31.6284,
            'longitude' => -7.9911,
            'status' => 'active',
            'is_available' => true,
        ]);

        Tour::create([
            'destination_id' => $marrakech->id,
            'professional_id' => $professional->id,
            'title' => 'Cheap Low Rated Walk',
            'description' => 'A weaker route that should not pass rating filters.',
            'duration' => 1,
            'price' => 35,
            'rating' => 2.1,
            'capacity' => 12,
            'meeting_point' => 'Bab Laksour',
            'latitude' => 31.6284,
            'longitude' => -7.9911,
            'status' => 'active',
            'is_available' => true,
        ]);

        $this->getJson('/api/discovery?types=hotels,tours&bbox=-8.02,31.60,-7.94,31.66&max_price=120&min_rating=4.5')
            ->assertOk()
            ->assertJsonPath('results.hotels.0.name', 'Budget Medina Stay')
            ->assertJsonPath('results.tours.0.title', 'Affordable Medina Craft Walk')
            ->assertJsonMissing(['name' => 'Luxury Medina Palace'])
            ->assertJsonMissing(['title' => 'Cheap Low Rated Walk']);
    }

    public function test_discovery_returns_facets_clusters_and_advanced_filters(): void
    {
        [$marrakech, $fes, $professional] = $this->geoFixture();

        Hotel::create([
            'destination_id' => $marrakech->id,
            'name' => 'Medina Spa Riad',
            'description' => 'A quiet riad with hammam and rooftop.',
            'address' => 'Marrakech Medina',
            'latitude' => 31.6271,
            'longitude' => -7.9892,
            'price' => 220,
            'stars' => 4.7,
            'amenities' => ['Hammam', 'Rooftop', 'Airport Transfer'],
            'status' => 'active',
        ]);

        Hotel::create([
            'destination_id' => $marrakech->id,
            'name' => 'Simple Medina Riad',
            'description' => 'A riad without spa amenities.',
            'address' => 'Marrakech Medina',
            'latitude' => 31.6272,
            'longitude' => -7.9894,
            'price' => 120,
            'stars' => 3.9,
            'amenities' => ['Wifi'],
            'status' => 'active',
        ]);

        Hotel::create([
            'destination_id' => $fes->id,
            'name' => 'Fes Hammam Palace',
            'description' => 'Outside the selected region.',
            'address' => 'Fes Medina',
            'latitude' => 34.0638,
            'longitude' => -4.9767,
            'price' => 190,
            'stars' => 4.8,
            'amenities' => ['Hammam'],
            'status' => 'active',
        ]);

        Tour::create([
            'destination_id' => $marrakech->id,
            'professional_id' => $professional->id,
            'title' => 'Premium Medina Orientation',
            'description' => 'Focused medina orientation.',
            'duration' => 1,
            'price' => 80,
            'rating' => 4.8,
            'capacity' => 8,
            'meeting_point' => 'Jemaa el-Fnaa',
            'latitude' => 31.6273,
            'longitude' => -7.9895,
            'status' => 'active',
            'is_available' => true,
        ]);

        $this->getJson('/api/discovery?types=hotels,tours&bbox=-8.02,31.60,-7.94,31.66&region=Marrakech-Safi&category=City&amenities=Hammam&min_stars=4.5&sort=rating&cluster_precision=3')
            ->assertOk()
            ->assertJsonPath('sort', 'rating')
            ->assertJsonPath('filters.region', 'Marrakech-Safi')
            ->assertJsonPath('filters.category', 'City')
            ->assertJsonPath('filters.amenities.0', 'Hammam')
            ->assertJsonPath('results.hotels.0.name', 'Medina Spa Riad')
            ->assertJsonMissing(['name' => 'Simple Medina Riad'])
            ->assertJsonMissing(['name' => 'Fes Hammam Palace'])
            ->assertJsonPath('summary.hotels', 1)
            ->assertJsonPath('facets.amenities.Hammam', 1)
            ->assertJsonPath('viewport.result_count', 2)
            ->assertJsonPath('meta.result_count', 2)
            ->assertJsonPath('meta.cluster_count', 2)
            ->assertJsonCount(2, 'clusters');
    }

    public function test_discovery_falls_back_when_meilisearch_is_unavailable(): void
    {
        $this->geoFixture();

        config([
            'discovery.engine' => 'meilisearch',
            'discovery.meilisearch.host' => 'http://127.0.0.1:9',
        ]);

        $this->getJson('/api/discovery?types=destinations&bbox=-8.02,31.60,-7.94,31.66')
            ->assertOk()
            ->assertJsonPath('engine', 'database-fallback')
            ->assertJsonPath('results.destinations.0.name', 'Marrakech');
    }

    public function test_discovery_validates_bad_bounds(): void
    {
        $this->getJson('/api/discovery?bbox=-8.02,32,-7.94,31')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Validation failed');

        $this->getJson('/api/discovery?q=a')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Validation failed');

        $this->getJson('/api/discovery?sort=random')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Validation failed');
    }

    private function geoFixture(): array
    {
        $user = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $user->id,
            'company_name' => 'Medina Guides',
            'professional_type' => 'guide',
            'verification_status' => 'verified',
        ]);

        $marrakech = Destination::create([
            'name' => 'Marrakech',
            'description' => 'Red city medina and gardens.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'category' => 'City',
            'highlights' => 'Medina riads and souks',
            'image_urls' => ['https://example.com/marrakech.jpg'],
        ]);

        $fes = Destination::create([
            'name' => 'Fes',
            'description' => 'Craft medina and heritage.',
            'region' => 'Fes-Meknes',
            'latitude' => 34.0181,
            'longitude' => -5.0078,
            'category' => 'City',
            'highlights' => 'Tanneries and riads',
            'image_urls' => ['https://example.com/fes.jpg'],
        ]);

        return [$marrakech, $fes, $professional];
    }
}
