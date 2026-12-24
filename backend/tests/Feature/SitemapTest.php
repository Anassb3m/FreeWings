<?php

namespace Tests\Feature;

use App\Models\Blog;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SitemapTest extends TestCase
{
    use RefreshDatabase;

    public function test_sitemap_index_returns_xml(): void
    {
        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/xml')
            ->assertSee('/sitemap-destinations.xml', false)
            ->assertSee('/sitemap-hotels.xml', false)
            ->assertSee('/sitemap-tours.xml', false)
            ->assertSee('/sitemap-blogs.xml', false);
    }

    public function test_content_sitemaps_include_public_urls(): void
    {
        $user = User::factory()->create(['role' => 'professional']);
        $professional = Professional::create([
            'user_id' => $user->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
        ]);

        $destination = Destination::create([
            'name' => 'Marrakech',
            'slug' => 'marrakech',
            'description' => 'A layered city full of gardens, markets, and architecture.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.6295,
            'longitude' => -7.9811,
            'image_urls' => [],
        ]);

        $hotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Riad Test',
            'description' => 'A quiet riad near the medina.',
            'address' => 'Medina',
            'image_urls' => [],
        ]);

        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Medina Walk',
            'description' => 'A guided walk through the old medina.',
            'duration' => 1,
            'image_urls' => [],
        ]);

        $blog = Blog::create([
            'author_id' => $user->id,
            'title' => 'Marrakech Guide',
            'slug' => 'marrakech-guide',
            'content' => 'A practical guide to Marrakech.',
            'status' => 'published',
            'image_urls' => [],
        ]);

        $hiddenHotel = Hotel::create([
            'destination_id' => $destination->id,
            'name' => 'Hidden Riad',
            'description' => 'Still under review.',
            'address' => 'Medina',
            'status' => 'pending',
            'image_urls' => [],
        ]);

        $hiddenTour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $professional->id,
            'title' => 'Hidden Walk',
            'description' => 'Still under review.',
            'duration' => 1,
            'status' => 'pending',
            'is_available' => true,
            'image_urls' => [],
        ]);

        $futureBlog = Blog::create([
            'author_id' => $user->id,
            'title' => 'Future Marrakech Guide',
            'slug' => 'future-marrakech-guide',
            'content' => 'Scheduled notes.',
            'status' => 'published',
            'publish_date' => now()->addDay(),
            'image_urls' => [],
        ]);

        $this->get('/sitemap-destinations.xml')->assertOk()->assertSee("/destinations/{$destination->slug}", false);
        $this->get('/sitemap-hotels.xml')
            ->assertOk()
            ->assertSee("/hotels/{$hotel->id}", false)
            ->assertDontSee("/hotels/{$hiddenHotel->id}", false);
        $this->get('/sitemap-tours.xml')
            ->assertOk()
            ->assertSee("/tours/{$tour->id}", false)
            ->assertDontSee("/tours/{$hiddenTour->id}", false);
        $this->get('/sitemap-blogs.xml')
            ->assertOk()
            ->assertSee("/blogs/{$blog->slug}", false)
            ->assertDontSee("/blogs/{$futureBlog->slug}", false);
    }
}
