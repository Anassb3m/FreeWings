<?php

use App\Http\Controllers\SitemapController;
use App\Http\Controllers\SeoController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "web" middleware group. Make something great!
|
*/

Route::get('/sitemap.xml', [SitemapController::class, 'index']);
Route::get('/sitemap-destinations.xml', [SitemapController::class, 'destinations']);
Route::get('/sitemap-hotels.xml', [SitemapController::class, 'hotels']);
Route::get('/sitemap-tours.xml', [SitemapController::class, 'tours']);
Route::get('/sitemap-blogs.xml', [SitemapController::class, 'blogs']);

Route::get('/robots.txt', function () {
    $content = "User-agent: *\nAllow: /\n\nSitemap: " . config('app.frontend_url', config('app.url')) . "/sitemap.xml\n";
    return response($content, 200, ['Content-Type' => 'text/plain']);
});

// Catch-all route to serve the React SPA with dynamic SEO injection
// We exclude api and storage routes
Route::get('/{any}', [SeoController::class, 'serve'])
    ->where('any', '^(?!api|storage).*$');
