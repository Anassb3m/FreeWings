<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    @foreach($destinations as $destination)
        <url>
            <loc>{{ $frontendUrl }}/destinations/{{ $destination->slug ?: $destination->id }}</loc>
            <lastmod>{{ $destination->updated_at->toAtomString() }}</lastmod>
            <changefreq>weekly</changefreq>
            <priority>0.8</priority>
        </url>
    @endforeach
</urlset>
