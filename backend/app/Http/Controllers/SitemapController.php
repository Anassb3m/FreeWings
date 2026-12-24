<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Blog;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Restaurant;
use App\Models\Tour;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    public function index(): Response
    {
        $baseUrl = $this->baseUrl();

        return $this->xml(
            '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'.
            $this->sitemap($baseUrl.'/sitemap-destinations.xml').
            $this->sitemap($baseUrl.'/sitemap-hotels.xml').
            $this->sitemap($baseUrl.'/sitemap-tours.xml').
            $this->sitemap($baseUrl.'/sitemap-blogs.xml').
            '</sitemapindex>'
        );
    }

    public function destinations(): Response
    {
        $baseUrl = $this->baseUrl();
        $urls = Destination::query()
            ->select('slug', 'updated_at')
            ->whereNotNull('slug')
            ->latest('updated_at')
            ->get()
            ->map(fn (Destination $destination) => [
                'loc' => $baseUrl.'/destinations/'.$destination->slug,
                'lastmod' => $destination->updated_at,
                'priority' => '0.8',
            ]);

        return $this->urlset($urls);
    }

    public function hotels(): Response
    {
        $baseUrl = $this->baseUrl();
        $urls = Hotel::query()
            ->publiclyVisible()
            ->select('id', 'updated_at')
            ->latest('updated_at')
            ->get()
            ->map(fn (Hotel $hotel) => [
                'loc' => $baseUrl.'/hotels/'.$hotel->id,
                'lastmod' => $hotel->updated_at,
                'priority' => '0.8',
            ]);

        return $this->urlset($urls);
    }

    public function tours(): Response
    {
        $baseUrl = $this->baseUrl();
        $urls = Tour::query()
            ->publiclyVisible()
            ->select('id', 'updated_at')
            ->latest('updated_at')
            ->get()
            ->map(fn (Tour $tour) => [
                'loc' => $baseUrl.'/tours/'.$tour->id,
                'lastmod' => $tour->updated_at,
                'priority' => '0.8',
            ]);

        return $this->urlset($urls);
    }

    public function blogs(): Response
    {
        $baseUrl = $this->baseUrl();
        $urls = Blog::query()
            ->where('status', 'published')
            ->where(fn ($query) => $query->whereNull('publish_date')->orWhere('publish_date', '<=', now()))
            ->whereNotNull('slug')
            ->select('slug', 'updated_at')
            ->latest('updated_at')
            ->get()
            ->map(fn (Blog $blog) => [
                'loc' => $baseUrl.'/blogs/'.$blog->slug,
                'lastmod' => $blog->updated_at,
                'priority' => '0.7',
            ]);

        return $this->urlset($urls);
    }

    public function generate(): Response
    {
        $baseUrl = config('app.frontend_url', config('app.url'));
        $urls = [
            ['loc' => $baseUrl . '/', 'lastmod' => now()->toAtomString(), 'priority' => '1.0'],
            ['loc' => $baseUrl . '/destinations', 'lastmod' => now()->toAtomString(), 'priority' => '0.9'],
            ['loc' => $baseUrl . '/tours', 'lastmod' => now()->toAtomString(), 'priority' => '0.9'],
            ['loc' => $baseUrl . '/hotels', 'lastmod' => now()->toAtomString(), 'priority' => '0.9'],
            ['loc' => $baseUrl . '/restaurants', 'lastmod' => now()->toAtomString(), 'priority' => '0.9'],
            ['loc' => $baseUrl . '/about', 'lastmod' => now()->toAtomString(), 'priority' => '0.7'],
            ['loc' => $baseUrl . '/contact', 'lastmod' => now()->toAtomString(), 'priority' => '0.7'],
        ];

        // Destinations
        Destination::select('id', 'updated_at')->get()->each(function ($item) use (&$urls, $baseUrl) {
            $urls[] = [
                'loc' => $baseUrl . '/destinations/' . $item->id,
                'lastmod' => $item->updated_at->toAtomString(),
                'priority' => '0.8'
            ];
        });

        // Tours
        Tour::select('id', 'updated_at')->where('status', 'active')->get()->each(function ($item) use (&$urls, $baseUrl) {
            $urls[] = [
                'loc' => $baseUrl . '/tours/' . $item->id,
                'lastmod' => $item->updated_at->toAtomString(),
                'priority' => '0.8'
            ];
        });

        // Hotels
        Hotel::select('id', 'updated_at')->where('status', 'active')->get()->each(function ($item) use (&$urls, $baseUrl) {
            $urls[] = [
                'loc' => $baseUrl . '/hotels/' . $item->id,
                'lastmod' => $item->updated_at->toAtomString(),
                'priority' => '0.8'
            ];
        });

        // Restaurants
        Restaurant::select('id', 'updated_at')->where('status', 'active')->get()->each(function ($item) use (&$urls, $baseUrl) {
            $urls[] = [
                'loc' => $baseUrl . '/restaurants/' . $item->id,
                'lastmod' => $item->updated_at->toAtomString(),
                'priority' => '0.8'
            ];
        });

        // Activities
        Activity::select('id', 'updated_at')->where('status', 'active')->get()->each(function ($item) use (&$urls, $baseUrl) {
            $urls[] = [
                'loc' => $baseUrl . '/activities/' . $item->id,
                'lastmod' => $item->updated_at->toAtomString(),
                'priority' => '0.8'
            ];
        });

        // Blogs
        Blog::select('id', 'updated_at')->where('status', 'published')->get()->each(function ($item) use (&$urls, $baseUrl) {
            $urls[] = [
                'loc' => $baseUrl . '/journal/' . $item->id,
                'lastmod' => $item->updated_at->toAtomString(),
                'priority' => '0.7'
            ];
        });

        $xml = '<?xml version="1.0" encoding="UTF-8"?>';
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';

        foreach ($urls as $url) {
            $xml .= '<url>';
            $xml .= '<loc>' . htmlspecialchars($url['loc']) . '</loc>';
            $xml .= '<lastmod>' . $url['lastmod'] . '</lastmod>';
            $xml .= '<priority>' . $url['priority'] . '</priority>';
            $xml .= '</url>';
        }

        $xml .= '</urlset>';

        return response($xml, 200, ['Content-Type' => 'application/xml']);
    }

    private function baseUrl(): string
    {
        return rtrim(config('app.frontend_url', config('app.url')), '/');
    }

    private function sitemap(string $loc): string
    {
        return '<sitemap><loc>'.htmlspecialchars($loc).'</loc><lastmod>'.now()->toAtomString().'</lastmod></sitemap>';
    }

    private function urlset($urls): Response
    {
        $xml = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';

        foreach ($urls as $url) {
            $xml .= '<url>';
            $xml .= '<loc>'.htmlspecialchars($url['loc']).'</loc>';
            $xml .= '<lastmod>'.$url['lastmod']->toAtomString().'</lastmod>';
            $xml .= '<priority>'.$url['priority'].'</priority>';
            $xml .= '</url>';
        }

        $xml .= '</urlset>';

        return $this->xml($xml);
    }

    private function xml(string $body): Response
    {
        return response('<?xml version="1.0" encoding="UTF-8"?>'.$body, 200, ['Content-Type' => 'application/xml']);
    }
}
