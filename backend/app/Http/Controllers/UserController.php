<?php

namespace App\Http\Controllers;

use App\Http\Resources\FavoriteResource;
use App\Http\Resources\ReviewResource;
use App\Http\Resources\UserResource;
use App\Models\Activity;
use App\Models\Blog;
use App\Models\Destination;
use App\Models\Hotel;
use App\Models\ModerationLog;
use App\Models\Restaurant;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function current()
    {
        return new UserResource(auth()->user()->load(['profile', 'professional']));
    }

    public function index(Request $request)
    {
        $validated = $request->validate([
            'role' => ['sometimes', Rule::in(['traveler', 'professional', 'admin'])],
            'account_status' => ['sometimes', Rule::in(['active', 'suspended'])],
            'search' => ['sometimes', 'string', 'max:255'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);
        $perPage = (int) ($validated['per_page'] ?? 20);

        $users = User::query()
            ->with(['professional'])
            ->when($validated['role'] ?? null, fn ($query, $role) => $query->where('role', $role))
            ->when($validated['account_status'] ?? null, fn ($query, $status) => (
                $status === 'active'
                    ? $query->where(function ($query) {
                        $query->whereNull('meta->account_status')
                            ->orWhere('meta->account_status', 'active');
                    })
                    : $query->where('meta->account_status', $status)
            ))
            ->when($validated['search'] ?? null, function ($query, $search) {

                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate($perPage);

        return UserResource::collection($users);
    }

    public function adminUpdate(Request $request, User $user)
    {
        $validated = $request->validate([
            'role' => ['sometimes', Rule::in(['traveler', 'professional', 'admin'])],
            'account_status' => ['sometimes', Rule::in(['active', 'suspended'])],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        if ($request->user()->is($user) && ($validated['account_status'] ?? null) === 'suspended') {
            return response()->json(['message' => 'You cannot suspend your own admin account.'], 409);
        }

        if ($request->user()->is($user) && isset($validated['role']) && $validated['role'] !== 'admin') {
            return response()->json(['message' => 'You cannot remove your own admin role.'], 409);
        }

        if (($validated['role'] ?? null) !== null && $user->role === 'admin' && $validated['role'] !== 'admin' && $this->isLastAdmin($user)) {
            return response()->json(['message' => 'The last admin account cannot be demoted.'], 409);
        }

        $updated = DB::transaction(function () use ($request, $user, $validated) {
            $before = [
                'role' => $user->role,
                'account_status' => $user->accountStatus(),
            ];

            if (isset($validated['role'])) {
                $user->role = $validated['role'];
            }

            if (isset($validated['account_status'])) {
                $meta = $user->meta ?? [];
                $meta['account_status'] = $validated['account_status'];
                $meta['account_status_updated_at'] = now()->toISOString();
                $meta['account_status_updated_by'] = $request->user()->id;
                $user->meta = $meta;
                $user->account_status = $validated['account_status'];

                if ($validated['account_status'] === 'suspended') {
                    $user->tokens()->delete();
                }
            }

            $user->save();

            if ($user->role === 'professional' && ! $user->professional()->exists()) {
                $user->professional()->create([
                    'company_name' => $user->name,
                    'professional_type' => 'guide',
                    'verification_status' => 'unverified',
                ]);
            }

            $after = [
                'role' => $user->role,
                'account_status' => $user->accountStatus(),
            ];

            ModerationLog::create([
                'action_type' => 'admin_user_update',
                'target_id' => $user->id,
                'target_type' => User::class,
                'moderator_id' => $request->user()->id,
                'status' => 'approved',
                'notes' => trim((string) ($validated['note'] ?? '')) ?: json_encode(['before' => $before, 'after' => $after]),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            return $user->fresh()->load(['profile', 'professional']);
        });

        return new UserResource($updated);
    }

    public function adminDestroy(Request $request, User $user)
    {
        if ($request->user()->is($user)) {
            return response()->json(['message' => 'You cannot retire your own admin account.'], 409);
        }

        if ($user->role === 'admin' && $this->isLastAdmin($user)) {
            return response()->json(['message' => 'The last admin account cannot be retired.'], 409);
        }

        $updated = DB::transaction(function () use ($request, $user) {
            $meta = $user->meta ?? [];
            $meta['account_status'] = 'suspended';
            $meta['retired_at'] = now()->toISOString();
            $meta['retired_by'] = $request->user()->id;
            $user->forceFill(['meta' => $meta, 'account_status' => 'suspended'])->save();
            $user->tokens()->delete();

            ModerationLog::create([
                'action_type' => 'admin_user_retire',
                'target_id' => $user->id,
                'target_type' => User::class,
                'moderator_id' => $request->user()->id,
                'status' => 'approved',
                'notes' => 'Account retired from admin dashboard; booking and audit history preserved.',
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            return $user->fresh()->load(['profile', 'professional']);
        });

        return (new UserResource($updated))
            ->response()
            ->setStatusCode(202);
    }

    public function show()
    {
        try {
            $id = auth()->user()->id;
            $user = User::with(['profile', 'reviews'])
                ->findOrFail($id);

            return response()->json([
                'user' => (new UserResource($user))->resolve(request()),
                'profile' => [
                    'avatar' => $user->profile->avatar ?? $user->avatar,
                    'bio' => $user->profile->bio ?? null,
                    'website' => $user->profile->website ?? null,
                    'joined_at' => $user->created_at->format('M Y'),
                    'reviews_count' => $user->reviews->count(),
                ],
            ]);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'User not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve user profile');
        }
    }

    private function isLastAdmin(User $user): bool
    {
        return $user->role === 'admin'
            && User::where('role', 'admin')->whereKeyNot($user->id)->count() === 0;
    }

    public function update(Request $request)
    {
        try {
            $id = auth()->user()->id;
            $user = User::findOrFail($id);

            $validated = $request->validate([
                'name' => 'sometimes|string|max:255',
                'email' => 'sometimes|email|max:255|unique:users,email,'.$id,
                'avatar' => 'nullable|url|max:2048',
                'bio' => 'nullable|string|max:1000',
                'website' => 'nullable|url|max:2048',
            ]);

            $user->update(collect($validated)->only(['name', 'email', 'avatar'])->all());

            if ($request->hasAny(['avatar', 'bio', 'website'])) {
                $user->profile()->updateOrCreate(
                    ['user_id' => $user->id],
                    collect($validated)->only(['avatar', 'bio', 'website'])->all()
                );
            }

            return new UserResource($user->fresh()->load(['profile', 'professional']));
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'User not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update user');
        }
    }

    public function reviews()
    {
        try {
            $reviews = auth()->user()->reviews()->with('reviewable')->latest()->paginate(10);

            return ReviewResource::collection($reviews);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve reviews');
        }
    }

    public function favorites()
    {
        try {
            $favorites = auth()->user()
                ->favorites()
                ->with('favorable')
                ->latest()
                ->get()
                ->filter(fn ($favorite) => $this->isPublicFavoriteTarget($favorite->favorable))
                ->values();

            return FavoriteResource::collection($favorites);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve favorites');
        }
    }

    public function addFavorite(Request $request)
    {
        try {
            $allowedTypes = [
                Destination::class,
                Hotel::class,
                Tour::class,
                Restaurant::class,
                Activity::class,
                Blog::class,
            ];

            $validated = $request->validate([
                'favorable_id' => 'required|uuid',
                'favorable_type' => ['required', 'string', Rule::in($allowedTypes)],
            ]);

            if (! $this->publicFavoriteTarget($validated['favorable_type'], $validated['favorable_id'])) {
                return response()->json(['message' => 'Favorite target not found'], 404);
            }

            $favorite = auth()->user()->favorites()->updateOrCreate([
                'favorable_id' => $validated['favorable_id'],
                'favorable_type' => $validated['favorable_type'],
            ])->load('favorable');

            return (new FavoriteResource($favorite))
                ->response()
                ->setStatusCode(201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to add favorite');
        }
    }

    public function removeFavorite($id)
    {
        try {
            $favorite = auth()->user()->favorites()->findOrFail($id);
            $favorite->delete();

            return response()->json(null, 204);
        } catch (ModelNotFoundException $e) {
            return response()->json(['message' => 'Favorite not found'], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to remove favorite');
        }
    }

    private function publicFavoriteTarget(string $type, string $id): ?Model
    {
        return match ($type) {
            Destination::class => Destination::query()->whereKey($id)->first(),
            Hotel::class => Hotel::query()->publiclyVisible()->whereKey($id)->first(),
            Tour::class => Tour::query()->publiclyVisible()->whereKey($id)->first(),
            Restaurant::class => Restaurant::query()->publiclyVisible()->whereKey($id)->first(),
            Activity::class => Activity::query()->publiclyVisible()->whereKey($id)->first(),
            Blog::class => Blog::query()->publiclyVisible()->whereKey($id)->first(),
            default => null,
        };
    }

    private function isPublicFavoriteTarget(?Model $target): bool
    {
        if (! $target) {
            return false;
        }

        return match (true) {
            $target instanceof Destination => true,
            $target instanceof Hotel,
            $target instanceof Tour,
            $target instanceof Restaurant,
            $target instanceof Activity,
            $target instanceof Blog => (bool) $this->publicFavoriteTarget($target::class, $target->getKey()),
            default => false,
        };
    }
}
