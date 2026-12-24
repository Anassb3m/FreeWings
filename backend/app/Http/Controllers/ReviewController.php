<?php

// app/Http/Controllers/API/ReviewController.php

namespace App\Http\Controllers;

use App\Http\Resources\ReviewResource;
use App\Models\Activity;
use App\Models\Booking;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Restaurant;
use App\Models\Review;
use App\Models\Room;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReviewController extends Controller
{
    public function featured(Request $request)
    {
        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'between:1,8'],
        ]);

        $reviews = Review::query()
            ->with(['user', 'reviewable'])
            ->where('rating', '>=', 4)
            ->whereNotNull('content')
            ->whereHasMorph(
                'reviewable',
                [Destination::class, Hotel::class, Restaurant::class, Tour::class, Activity::class],
                function ($query, string $type) {
                    if ($type !== Destination::class) {
                        $query->publiclyVisible();
                    }
                }
            )
            ->orderByDesc('rating')
            ->latest()
            ->limit($validated['per_page'] ?? 4)
            ->get();

        return ReviewResource::collection($reviews);
    }

    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'type' => ['sometimes', Rule::in(['destination', 'hotel', 'restaurant', 'tour', 'activity'])],
                'rating' => ['sometimes', 'integer', 'between:1,5'],
                'search' => ['sometimes', 'string', 'max:120'],
                'per_page' => ['sometimes', 'integer', 'between:1,50'],
            ]);

            $typeMap = [
                'destination' => Destination::class,
                'hotel' => Hotel::class,
                'restaurant' => Restaurant::class,
                'tour' => Tour::class,
                'activity' => Activity::class,
            ];

            $reviews = Review::query()
                ->with(['user', 'reviewable'])
                ->when(isset($validated['type']), function ($query) use ($validated, $typeMap) {
                    $query->where('reviewable_type', $typeMap[$validated['type']]);
                })
                ->when(isset($validated['rating']), function ($query) use ($validated) {
                    $query->where('rating', '>=', $validated['rating']);
                })
                ->when(isset($validated['search']), function ($query) use ($validated) {
                    $search = $validated['search'];
                    $query->where(function ($nested) use ($search) {
                        $nested->where('content', 'like', "%{$search}%")
                            ->orWhereHas('user', function ($userQuery) use ($search) {
                                $userQuery->where('name', 'like', "%{$search}%")
                                    ->orWhere('email', 'like', "%{$search}%");
                            });
                    });
                })
                ->orderBy('created_at', 'desc')
                ->paginate($validated['per_page'] ?? 10);

            return ReviewResource::collection($reviews);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve reviews');
        }
    }

    public function show($id)
    {
        try {
            return new ReviewResource(Review::with(['user.profile', 'reviewable'])->findOrFail($id));
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Review not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve review');
        }
    }

    public function store(Request $request)
    {
        try {
            $payload = $request->all();
            if (! isset($payload['content']) && isset($payload['comment'])) {
                $payload['content'] = $payload['comment'];
            }

            $validated = validator($payload, [
                'content' => 'required|string|min:10|max:2000',
                'rating' => 'required|integer|between:1,5',
                'reviewable_type' => 'required|in:App\Models\Destination,App\Models\Hotel,App\Models\Activity,App\Models\Tour,App\Models\Restaurant',
                'reviewable_id' => 'required|uuid',
            ])->validate();

            $reviewTarget = $this->publicReviewTarget($validated['reviewable_type'], $validated['reviewable_id']);

            if (! $reviewTarget) {
                return response()->json(['message' => 'Review target not found.'], 404);
            }

            if (! $this->userHasVerifiedExperience(auth()->user(), $reviewTarget)) {
                return response()->json(['message' => 'Only verified guests can review this item.'], 403);
            }

            $exists = Review::where([
                'user_id' => auth()->id(),
                'reviewable_type' => $validated['reviewable_type'],
                'reviewable_id' => $validated['reviewable_id'],
            ])->exists();

            if ($exists) {
                return response()->json([
                    'message' => 'You have already reviewed this item.',
                ], 409);
            }

            $validated['user_id'] = auth()->id();

            $review = Review::create($validated)->load(['user', 'reviewable']);

            return (new ReviewResource($review))
                ->response()
                ->setStatusCode(201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to create review');
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $review = Review::findOrFail($id);

            if (! $this->canManageReview($review)) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }

            $payload = $request->all();
            if (! isset($payload['content']) && isset($payload['comment'])) {
                $payload['content'] = $payload['comment'];
            }

            $validated = validator($payload, [
                'content' => 'sometimes|string|min:10|max:2000',
                'rating' => 'sometimes|integer|between:1,5',
            ])->validate();

            $review->update($validated);

            return new ReviewResource($review->fresh()->load(['user', 'reviewable']));
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Review not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update review');
        }
    }

    public function destroy(Request $request, $id)
    {
        try {
            $review = Review::findOrFail($id);

            if (! $this->canManageReview($review)) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }

            if ($request->user()?->isAdmin()) {
                $this->auditAdminAction(
                    $request,
                    'review_deleted',
                    $review,
                    'removed',
                    "Removed {$review->rating}-star review for {$review->reviewable_type}."
                );
            }

            $review->delete();

            return response()->json(null, 204);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Review not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to delete review');
        }
    }

    private function canManageReview(Review $review): bool
    {
        return auth()->user()?->isAdmin() || $review->user_id === auth()->id();
    }

    private function publicReviewTarget(string $type, string $id): ?Model
    {
        return match ($type) {
            Destination::class => Destination::query()->whereKey($id)->first(),
            Hotel::class => Hotel::query()->publiclyVisible()->whereKey($id)->first(),
            Activity::class => Activity::query()->publiclyVisible()->whereKey($id)->first(),
            Tour::class => Tour::query()->publiclyVisible()->whereKey($id)->first(),
            Restaurant::class => Restaurant::query()->publiclyVisible()->whereKey($id)->first(),
            default => null,
        };
    }

    private function userHasVerifiedExperience(?User $user, Model $target): bool
    {
        if (! $user) {
            return false;
        }

        return match (true) {
            $target instanceof Destination => $this->verifiedBookingQuery($user)
                ->where(function ($query) use ($target) {
                    $query
                        ->orWhere(function ($nested) use ($target) {
                            $nested->where('bookable_type', Tour::class)
                                ->whereIn('bookable_id', Tour::query()->select('id')->where('destination_id', $target->id));
                        })
                        ->orWhere(function ($nested) use ($target) {
                            $nested->where('bookable_type', Activity::class)
                                ->whereIn('bookable_id', Activity::query()->select('id')->where('destination_id', $target->id));
                        })
                        ->orWhere(function ($nested) use ($target) {
                            $nested->where('bookable_type', Hotel::class)
                                ->whereIn('bookable_id', Hotel::query()->select('id')->where('destination_id', $target->id));
                        })
                        ->orWhere(function ($nested) use ($target) {
                            $nested->where('bookable_type', Room::class)
                                ->whereIn('bookable_id', Room::query()
                                    ->select('rooms.id')
                                    ->join('hotels', 'rooms.hotel_id', '=', 'hotels.id')
                                    ->where('hotels.destination_id', $target->id));
                        })
                        ->orWhere(function ($nested) use ($target) {
                            $nested->where('bookable_type', Restaurant::class)
                                ->whereIn('bookable_id', Restaurant::query()->select('id')->where('destination_id', $target->id));
                        });
                })
                ->exists(),
            $target instanceof Hotel => $this->verifiedBookingQuery($user)
                ->where(function ($query) use ($target) {
                    $query
                        ->orWhere(function ($nested) use ($target) {
                            $nested->where('bookable_type', Hotel::class)
                                ->where('bookable_id', $target->id);
                        })
                        ->orWhere(function ($nested) use ($target) {
                            $nested->where('bookable_type', Room::class)
                                ->whereIn('bookable_id', Room::query()->select('id')->where('hotel_id', $target->id));
                        });
                })
                ->exists(),
            $target instanceof Tour,
            $target instanceof Activity,
            $target instanceof Restaurant => $this->verifiedBookingQuery($user)
                ->where('bookable_type', $target::class)
                ->where('bookable_id', $target->id)
                ->exists(),
            default => false,
        };
    }

    private function verifiedBookingQuery(User $user)
    {
        return Booking::query()
            ->where('user_id', $user->id)
            ->whereIn('status', [Booking::STATUS_CONFIRMED, Booking::STATUS_COMPLETED])
            ->whereDate('start_date', '<=', today());
    }
}
