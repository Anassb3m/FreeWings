<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Blog;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Restaurant;
use App\Models\Tour;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class SeoController extends Controller
{
    public function serve(Request $request, string $any = '')
    {
        // Define path to the frontend index.html
        // Assuming typical deployment where frontend build is in public/app or served via Laravel
        $indexPath = base_path('../frontend/dist/index.html');
        
        // Fallback for local dev or alternative structure
        if (!File::exists($indexPath)) {
            $indexPath = public_path('index.html');
        }

        if (!File::exists($indexPath)) {
            return response('Frontend not built. Run npm run build.', 404);
        }

        $html = File::get($indexPath);
        
        $title = 'FreeWings | Curated Moroccan Travel Experiences';
        $description = 'Discover curated destinations, riads, restaurants, tours, and travel stories across Morocco with FreeWings.';
        $image = 'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?q=80&w=1200&auto=format&fit=crop';
        
        $segments = explode('/', trim($request->getPathInfo(), '/'));

        if (count($segments) >= 2) {
            $type = $segments[0];
            $id = $segments[1];
            
            // Check if ID is a valid UUID before querying
            if (preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $id)) {
                $model = match($type) {
                    'destinations' => Destination::find($id),
                    'hotels' => Hotel::find($id),
                    'tours' => Tour::find($id),
                    'restaurants' => Restaurant::find($id),
                    'activities' => Activity::find($id),
                    'journal' => Blog::find($id),
                    default => null,
                };

                if ($model) {
                    $title = ($model->name ?? $model->title) . ' | FreeWings';
                    $description = $model->description ?? $model->excerpt ?? $description;
                    
                    if (!empty($model->image_urls) && is_array($model->image_urls)) {
                        $image = $model->image_urls[0];
                    } elseif (!empty($model->image_url)) {
                        $image = $model->image_url;
                    }
                }
            }
        }

        // Replace default tags with dynamic ones
        $html = preg_replace('/<title>.*?<\/title>/s', "<title>{$title}</title>", $html);
        $html = preg_replace('/<meta name="description" content=".*?">/s', '<meta name="description" content="' . htmlspecialchars($description, ENT_QUOTES) . '">', $html);
        $html = preg_replace('/<meta property="og:title" content=".*?">/s', '<meta property="og:title" content="' . htmlspecialchars($title, ENT_QUOTES) . '">', $html);
        $html = preg_replace('/<meta property="og:description" content=".*?">/s', '<meta property="og:description" content="' . htmlspecialchars($description, ENT_QUOTES) . '">', $html);
        $html = preg_replace('/<meta property="og:image" content=".*?">/s', '<meta property="og:image" content="' . htmlspecialchars($image, ENT_QUOTES) . '">', $html);
        $html = preg_replace('/<meta name="twitter:title" content=".*?">/s', '<meta name="twitter:title" content="' . htmlspecialchars($title, ENT_QUOTES) . '">', $html);
        $html = preg_replace('/<meta name="twitter:description" content=".*?">/s', '<meta name="twitter:description" content="' . htmlspecialchars($description, ENT_QUOTES) . '">', $html);
        $html = preg_replace('/<meta name="twitter:image" content=".*?">/s', '<meta name="twitter:image" content="' . htmlspecialchars($image, ENT_QUOTES) . '">', $html);

        return response($html);
    }
}
