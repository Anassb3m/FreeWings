<?php

namespace Tests\Feature;

use App\Models\Destination;
use App\Models\ExchangeRate;
use App\Models\Hotel;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LocalizationCurrencyTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_returns_content_in_requested_locale_with_fallback_translations(): void
    {
        $destination = Destination::create([
            'name' => ['en' => 'Marrakech', 'fr' => 'Marrakech rouge'],
            'description' => ['en' => 'Red city discovery.', 'fr' => 'Découverte de la ville rouge.'],
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'category' => 'City',
            'image_urls' => ['https://example.com/marrakech.jpg'],
        ]);

        $this->withHeader('X-FreeWings-Locale', 'fr')
            ->getJson("/api/destinations/{$destination->id}")
            ->assertOk()
            ->assertHeader('Content-Language', 'fr')
            ->assertJsonPath('data.name', 'Marrakech rouge')
            ->assertJsonPath('data.description', 'Découverte de la ville rouge.')
            ->assertJsonPath('data.translations.name.en', 'Marrakech');
    }

    public function test_tour_accepts_translation_objects_and_reads_selected_locale(): void
    {
        $destination = Destination::create([
            'name' => ['en' => 'Agafay'],
            'description' => ['en' => 'Stone desert close to Marrakech.'],
            'region' => 'Marrakech-Safi',
            'latitude' => 31.4424,
            'longitude' => -8.1386,
            'category' => 'Desert',
            'image_urls' => ['https://example.com/agafay.jpg'],
        ]);
        $user = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $user->id,
            'company_name' => 'Agafay Guides',
            'professional_type' => 'guide',
            'verification_status' => 'verified',
        ]);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => ['en' => 'Agafay Sunset', 'es' => 'Atardecer en Agafay'],
            'description' => ['en' => 'Tea, dunes, and a calm return.', 'es' => 'Té, dunas y regreso tranquilo.'],
            'duration' => 1,
            'price' => 450,
            'capacity' => 8,
            'meeting_point' => ['en' => 'Hotel pickup', 'es' => 'Recogida en hotel'],
            'latitude' => 31.4424,
            'longitude' => -8.1386,
            'status' => 'active',
            'is_available' => true,
        ]);

        $this->withHeader('X-FreeWings-Locale', 'es')
            ->getJson("/api/tours/{$tour->id}")
            ->assertOk()
            ->assertHeader('Content-Language', 'es')
            ->assertJsonPath('data.title', 'Atardecer en Agafay')
            ->assertJsonPath('data.meeting_point', 'Recogida en hotel')
            ->assertJsonPath('data.translations.title.en', 'Agafay Sunset');
    }

    public function test_currency_rates_are_mad_based_and_checkout_currency_stays_mad(): void
    {
        ExchangeRate::create([
            'base_currency' => 'MAD',
            'rates' => ['MAD' => 1, 'EUR' => 0.091, 'USD' => 0.099, 'GBP' => 0.077],
            'source' => 'test',
            'fetched_at' => now(),
        ]);

        $this->getJson('/api/currency/rates')
            ->assertOk()
            ->assertJsonPath('base', 'MAD')
            ->assertJsonPath('checkout_currency', 'MAD')
            ->assertJsonPath('rates.EUR', 0.091)
            ->assertJsonPath('supported.0', 'MAD');
    }
}
