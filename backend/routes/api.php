<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\AdminActivityController;
use App\Http\Controllers\AdminBlogController;
use App\Http\Controllers\AdminDestinationController;
use App\Http\Controllers\AdminHotelController;
use App\Http\Controllers\AdminProfessionalVerificationController;
use App\Http\Controllers\AdminRestaurantController;
use App\Http\Controllers\AdminStatsController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\ClientTelemetryController;
use App\Http\Controllers\CmiPaymentController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\CurrencyController;
use App\Http\Controllers\DestinationController;
use App\Http\Controllers\DiscoveryController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\HotelController;
use App\Http\Controllers\ModerationLogController;
use App\Http\Controllers\PaymentEventController;
use App\Http\Controllers\ProfessionalController;
use App\Http\Controllers\RestaurantController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\TourController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:60,1')->get('/health', [HealthController::class, 'publicStatus']);
Route::middleware('throttle:120,1')->get('/currency/rates', CurrencyController::class);

// Authentication Routes
Route::prefix('auth')->group(function () {
    Route::middleware('throttle:10,1')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::middleware('account.active')->get('/me', [AuthController::class, 'me']);
        Route::post('/email/verification-notification', [AuthController::class, 'sendVerificationEmail'])->middleware('throttle:6,1');
    });

    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,1');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->name('password.reset');
    Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])->middleware(['signed', 'throttle:6,1'])->name('verification.verify');
});

Route::middleware(['auth:sanctum', 'account.active'])->group(function () {
    Route::get('/user', [UserController::class, 'current']); // Legacy fallback
});

// Destinations
Route::get('/destinations/featured', [DestinationController::class, 'featured']);
Route::get('/destinations', [DestinationController::class, 'index']);
Route::get('/destinations/{id}', [DestinationController::class, 'show']);
Route::get('/destinations/{id}/reviews', [DestinationController::class, 'reviews']);

Route::get('/tours/featured', [TourController::class, 'featured']);
Route::get('/tours', [TourController::class, 'index']);
Route::get('/tours/{id}', [TourController::class, 'show']);
Route::get('/tours/{id}/reviews', [TourController::class, 'reviews']);

// Hotels & Restaurants
Route::get('/hotels', [HotelController::class, 'index']);
Route::get('/hotels/{id}', [HotelController::class, 'show']);
Route::get('/restaurants', [RestaurantController::class, 'index']);
Route::get('/restaurants/{id}', [RestaurantController::class, 'show']);

// Blogs
Route::get('/blogs/latest', [BlogController::class, 'latest']);
Route::get('/blogs', [BlogController::class, 'index']);
Route::get('/blogs/{id}', [BlogController::class, 'show']);

// Activities
Route::get('/activities', [ActivityController::class, 'index']);
Route::get('/activities/{id}', [ActivityController::class, 'show']);

// Search (with rate limiting)
Route::middleware('throttle:30,1')->get('/search', [SearchController::class, 'unifiedSearch']);
Route::middleware('throttle:120,1')->get('/discovery', [DiscoveryController::class, 'index']);

// Public social proof
Route::get('/reviews/featured', [ReviewController::class, 'featured']);

// Booking availability quote
Route::middleware('throttle:240,1')->get('/booking-availability', [BookingController::class, 'availability']);

// Contact Form (public, rate-limited)
Route::middleware('throttle:5,1')->post('/contact', [ContactController::class, 'submitContactForm']);
Route::withoutMiddleware('throttle:api')
    ->middleware('throttle:900,1')
    ->post('/client-events', [ClientTelemetryController::class, 'store']);
Route::middleware('throttle:10,1')->post('/payments/cmi/callback', [CmiPaymentController::class, 'callback']);
Route::post('/payments/cmi/mock-gateway', [CmiPaymentController::class, 'mockGateway']);

// Authenticated User Routes
Route::middleware(['auth:sanctum', 'account.active'])->prefix('user')->group(function () {
    // Reviews (with rate limiting)
    Route::middleware('throttle:10,1')->group(function () {
        Route::post('/reviews', [ReviewController::class, 'store']);
        Route::put('/reviews/{id}', [ReviewController::class, 'update']);
        Route::delete('/reviews/{id}', [ReviewController::class, 'destroy']);
    });

    // User Profile
    Route::prefix('profile')->group(function () {
        Route::get('/', [UserController::class, 'show']);
        Route::put('/', [UserController::class, 'update']);
        Route::get('/reviews', [UserController::class, 'reviews']);
        Route::get('/favorites', [UserController::class, 'favorites']);
        Route::post('/favorites', [UserController::class, 'addFavorite']);
        Route::delete('/favorites/{id}', [UserController::class, 'removeFavorite']);
    });

    // Bookings
    Route::get('/bookings', [BookingController::class, 'userBookings']);
    Route::post('/bookings', [BookingController::class, 'store']);
    Route::get('/bookings/{id}', [BookingController::class, 'show']);
    Route::post('/bookings/{id}/cancel', [BookingController::class, 'cancel']);
    Route::post('/bookings/{id}/payments/cmi/checkout', [CmiPaymentController::class, 'checkout']);
    Route::get('/payments/cmi/status', [CmiPaymentController::class, 'status']);
});

// Admin Routes (with rate limiting)
Route::middleware(['auth:sanctum', 'account.active', 'admin', 'throttle:600,1'])->prefix('admin')->group(function () {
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

    // Stats dashboard
    Route::get('/stats', [AdminStatsController::class, 'stats']);
    Route::get('/health', [HealthController::class, 'admin']);

    // Pending listings moderation
    Route::get('/listings/pending', [AdminStatsController::class, 'pendingListings']);
    Route::post('/listings/{type}/{id}/approve', [AdminStatsController::class, 'approveListing']);
    Route::post('/listings/{type}/{id}/reject', [AdminStatsController::class, 'rejectListing']);

    // Contact messages management
    Route::get('/contact-messages', [ContactController::class, 'getMessages']);
    Route::put('/contact-messages/{id}', [ContactController::class, 'updateMessage']);

    // Users
    Route::get('/users', [UserController::class, 'index']);
    Route::put('/users/{user}', [UserController::class, 'adminUpdate']);
    Route::delete('/users/{user}', [UserController::class, 'adminDestroy']);

    // Audit trail
    Route::get('/audit-logs', [ModerationLogController::class, 'index']);
    Route::get('/audit-logs/{id}', [ModerationLogController::class, 'show']);

    // Booking financial reconciliation
    Route::get('/bookings', [BookingController::class, 'adminBookings']);
    Route::get('/payment-events', [PaymentEventController::class, 'index']);
    Route::get('/payment-events/export', [PaymentEventController::class, 'export']);
    Route::get('/payments/cmi/configuration', [CmiPaymentController::class, 'configuration']);
    Route::post('/payments/cmi/certification-payload', [CmiPaymentController::class, 'certificationPayload']);
    Route::post('/payments/cmi/certification-replay', [CmiPaymentController::class, 'certificationReplay']);
    Route::post('/bookings/{id}/confirm', [BookingController::class, 'confirm']);
    Route::post('/bookings/{id}/reject', [BookingController::class, 'reject']);
    Route::post('/bookings/{id}/mark-paid', [BookingController::class, 'markPaid']);
    Route::post('/bookings/{id}/refund', [BookingController::class, 'refund']);

    // Professional verification
    Route::get('/professionals/pending', [AdminProfessionalVerificationController::class, 'pending']);
    Route::post('/professionals/{id}/approve', [AdminProfessionalVerificationController::class, 'approve']);
    Route::post('/professionals/{id}/reject', [AdminProfessionalVerificationController::class, 'reject']);
});

// Professional Routes
Route::prefix('professional')->middleware(['auth:sanctum', 'account.active', 'professional'])->group(function () {
    // Tour Operations
    Route::get('/tours', [ProfessionalController::class, 'listTours']);
    Route::post('/tours', [ProfessionalController::class, 'createTour']);
    Route::put('/tours/{tour}', [ProfessionalController::class, 'updateTour']);
    Route::delete('/tours/{tour}', [ProfessionalController::class, 'deleteTour']);

    // Profile & Schedule
    Route::post('/verify', [ProfessionalController::class, 'submitVerification']);
    Route::put('/schedule', [ProfessionalController::class, 'updateSchedule']);

    // Bookings management
    Route::get('/bookings', [BookingController::class, 'professionalBookings']);
    Route::post('/bookings/{id}/confirm', [BookingController::class, 'confirm']);
    Route::post('/bookings/{id}/reject', [BookingController::class, 'reject']);
});
