<?php

use App\Http\Controllers\ProfessionalController;
use App\Http\Controllers\AdminActivityController;
use App\Http\Controllers\AdminBlogController;
use App\Http\Controllers\AdminDestinationController;
use App\Http\Controllers\AdminHotelController;
use App\Http\Controllers\AdminRestaurantController;
use App\Http\Controllers\ActivityController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\DestinationController;
use App\Http\Controllers\HotelController;
use App\Http\Controllers\RestaurantController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\TourController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProfileController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Authentication Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [UserController::class, 'current']);

    // Route::get('/users/{user}/profile', [ProfileController::class, 'show']);
    // Route::put('/users/{user}/profile', [ProfileController::class, 'update']);
});

// Destinations
Route::get('/destinations', [DestinationController::class, 'index']);
Route::get('/destinations/{id}', [DestinationController::class, 'show']);
Route::get('/destinations/{id}/reviews', [DestinationController::class, 'reviews']);

Route::get('/tours', [TourController::class, 'index']);
Route::get('/tours/{id}', [TourController::class, 'show']);
Route::get('/tours/{id}/reviews', [TourController::class, 'reviews']);
    
// Hotels & Restaurants
Route::get('/hotels', [HotelController::class, 'index']);
Route::get('/hotels/{id}', [HotelController::class, 'show']);
Route::get('/restaurants', [RestaurantController::class, 'index']);
Route::get('/restaurants/{id}', [RestaurantController::class, 'show']);
    
// Blogs
Route::get('/blogs', [BlogController::class, 'index']);
Route::get('/blogs/{id}', [BlogController::class, 'show']);
    
// Activities
Route::get('/activities', [ActivityController::class, 'index']);
    
// Search
Route::post('/search', [SearchController::class, 'unifiedSearch']);

// Add these routes
Route::get('/destinations/featured', [DestinationController::class, 'featured']);
Route::get('/tours/featured', [TourController::class, 'featured']);
Route::get('/blogs/latest', [BlogController::class, 'latest']);


// Authenticated User Routes
Route::middleware('auth:sanctum')->prefix('user')->group(function () {
    // Reviews
    Route::post('/reviews', [ReviewController::class, 'store']);
    Route::put('/reviews/{id}', [ReviewController::class, 'update']);
    Route::delete('/reviews/{id}', [ReviewController::class, 'destroy']);
    
    // User Profile
    Route::prefix('profile')->group(function () {
        Route::get('/', [UserController::class, 'show']);
        Route::put('/', [UserController::class, 'update']);
        Route::get('/reviews', [UserController::class, 'reviews']);
    });
});

// Admin Routes
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    // Destinations Management
    Route::apiResource('destinations', AdminDestinationController::class);
    
    // Hotels & Restaurants Management
    Route::apiResource('hotels', AdminHotelController::class);
    Route::apiResource('restaurants', AdminRestaurantController::class);
    
    // Content Management
    Route::apiResource('blogs', AdminBlogController::class);
    Route::apiResource('activities', AdminActivityController::class);
    
    // Reviews Moderation
    Route::get('/reviews', [ReviewController::class, 'index']);
    Route::delete('/reviews/{id}', [ReviewController::class, 'destroy']);
});

// Professional Routes
Route::prefix('professional')->middleware(['auth:sanctum'])->group(function () {
    // Tour Operations
    Route::get('/tours', [ProfessionalController::class, 'listTours']);
    Route::post('/tours', [ProfessionalController::class, 'createTour']);
    Route::put('/tours/{tour}', [ProfessionalController::class, 'updateTour']);
    Route::delete('/tours/{tour}', [ProfessionalController::class, 'deleteTour']);

    // Profile & Schedule
    Route::post('/verify', [ProfessionalController::class, 'submitVerification']);
    Route::put('/schedule', [ProfessionalController::class, 'updateSchedule']);
});
