<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use App\Models\Blog;
use App\Models\Booking;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Professional;
use App\Models\Restaurant;
use App\Models\Review;
use App\Models\Tour;
use App\Models\User;
use App\Mail\ListingStatusUpdated;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class AdminStatsController extends Controller
{
    /**
     * Return real platform-wide stats for the admin dashboard.
     */
    public function stats()
    {
        $stats = [
            'users_count' => User::count(),
            'travelers_count' => User::where('role', 'traveler')->count(),
            'professionals_count' => User::where('role', 'professional')->count(),
            'professional_verifications_pending' => Professional::where('verification_status', 'pending')->count(),
            'bookings_count' => Booking::count(),
            'bookings_confirmed' => Booking::where('status', 'confirmed')->count(),
            'bookings_pending' => Booking::where('status', 'pending')->count(),
            'reviews_count' => Review::count(),
            'destinations_count' => Destination::count(),
            'hotels_count' => Hotel::count(),
            'tours_count' => Tour::count(),
            'restaurants_count' => Restaurant::count(),
            'blogs_count' => Blog::count(),
            'revenue_total' => (float) Booking::where('status', 'confirmed')
                ->where('payment_status', Booking::PAYMENT_PAID)
                ->sum('total_price'),
        ];

        return response()->json($stats);
    }

    /**
     * Return pending/draft listings across all content types.
     */
    public function pendingListings()
    {
        $pending = [];

        $hotels = Hotel::where('status', 'pending')
            ->with('destination')
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn ($hotel) => $this->pendingListingPayload($hotel, 'hotel'));

        $tours = Tour::where('status', 'pending')
            ->with('destination')
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn ($tour) => $this->pendingListingPayload($tour, 'tour'));

        $restaurants = Restaurant::where('status', 'pending')
            ->with('destination')
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn ($restaurant) => $this->pendingListingPayload($restaurant, 'restaurant'));

        $activities = Activity::where('status', 'pending')
            ->with('destination')
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn ($activity) => $this->pendingListingPayload($activity, 'activity'));

        $blogs = Blog::where('status', 'draft')
            ->with('author')
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn ($blog) => $this->pendingListingPayload($blog, 'blog'));

        $pending = collect()
            ->merge($hotels->all())
            ->merge($tours->all())
            ->merge($restaurants->all())
            ->merge($activities->all())
            ->merge($blogs->all())
            ->sortByDesc('created_at')
            ->values();

        return response()->json([
            'data' => $pending,
            'meta' => ['total' => $pending->count()],
        ]);
    }

    private function pendingListingPayload($listing, string $type): array
    {
        return [
            'id' => (string) $listing->getKey(),
            'listing_type' => $type,
            'name' => $listing->name ?? $listing->title ?? 'Untitled',
            'title' => $listing->title ?? $listing->name ?? 'Untitled',
            'status' => $listing->status,
            'destination' => $listing->relationLoaded('destination') && $listing->destination ? [
                'id' => $listing->destination->id,
                'name' => $listing->destination->name,
                'region' => $listing->destination->region,
            ] : null,
            'price' => isset($listing->price) ? (float) $listing->price : null,
            'created_at' => optional($listing->created_at)->toISOString(),
        ];
    }

    /**
     * Approve a listing by type and ID.
     */
    public function approveListing(Request $request, string $type, string $id)
    {
        $model = $this->resolveModel($type);
        if (! $model) {
            return response()->json(['message' => 'Invalid listing type'], 422);
        }

        $listing = $model::findOrFail($id);
        $listing->update($this->approvalAttributes($type));
        $this->auditAdminAction(
            $request,
            'listing_approval',
            $listing,
            'approved',
            "Approved {$type} listing"
        );

        $this->notifyListingOwner($listing, $type, $this->approvedStatus($type));

        return response()->json(['message' => 'Listing approved successfully', 'listing' => $listing]);
    }

    /**
     * Reject a listing by type and ID.
     */
    public function rejectListing(Request $request, string $type, string $id)
    {
        $model = $this->resolveModel($type);
        if (! $model) {
            return response()->json(['message' => 'Invalid listing type'], 422);
        }

        $listing = $model::findOrFail($id);
        $listing->update($this->rejectionAttributes($type));
        $this->auditAdminAction(
            $request,
            'listing_rejection',
            $listing,
            'rejected',
            "Rejected {$type} listing"
        );

        $this->notifyListingOwner($listing, $type, $this->rejectedStatus($type));

        return response()->json(['message' => 'Listing rejected', 'listing' => $listing]);
    }

    private function resolveModel(string $type): ?string
    {
        return match ($type) {
            'hotel' => \App\Models\Hotel::class,
            'tour' => \App\Models\Tour::class,
            'restaurant' => \App\Models\Restaurant::class,
            'activity' => \App\Models\Activity::class,
            'blog' => \App\Models\Blog::class,
            default => null,
        };
    }

    private function approvedStatus(string $type): string
    {
        return $type === 'blog' ? 'published' : 'active';
    }

    private function rejectedStatus(string $type): string
    {
        return $type === 'blog' ? 'archived' : 'rejected';
    }

    private function approvalAttributes(string $type): array
    {
        $attributes = ['status' => $this->approvedStatus($type)];

        if ($type === 'tour') {
            $attributes['is_available'] = true;
        }

        return $attributes;
    }

    private function rejectionAttributes(string $type): array
    {
        $attributes = ['status' => $this->rejectedStatus($type)];

        if ($type === 'tour') {
            $attributes['is_available'] = false;
        }

        return $attributes;
    }

    private function notifyListingOwner($listing, string $type, string $newStatus): void
    {
        $listingName = $listing->title ?? $listing->name ?? 'Untitled';

        // Tours have a professional owner
        if ($type === 'tour' && $listing->professional) {
            $owner = $listing->professional->user ?? null;
            if ($owner?->email) {
                Mail::to($owner->email)->send(new ListingStatusUpdated($type, $listingName, $newStatus));
            }
        }
    }
}
