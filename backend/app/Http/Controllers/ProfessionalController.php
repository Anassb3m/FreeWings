<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProfessionalResource;
use App\Http\Resources\TourResource;
use App\Models\Booking;
use Illuminate\Http\Request;

class ProfessionalController extends Controller
{
    // Tour Management (Basic Implementation)
    public function listTours()
    {
        try {
            $professional = auth()->user()->professional;

            if (! $professional) {
                return response()->json([
                    'message' => 'Professional profile not found',
                ], 404);
            }

            $tours = $professional->tours()
                ->with(['destination', 'professional'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->when(request('status'), fn ($q, $status) => $q->where('status', $status))
                ->orderBy('created_at', 'desc')
                ->paginate(10);

            return TourResource::collection($tours);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve tours');
        }
    }

    public function createTour(Request $request)
    {
        $professional = auth()->user()->professional;

        if (! $professional) {
            return response()->json([
                'message' => 'Professional profile not found. Please complete your profile first.',
            ], 404);
        }

        if (! $professional->isVerified()) {
            return response()->json([
                'message' => 'Professional verification is required before submitting tours.',
            ], 403);
        }

        $validated = $request->validate([
            'title' => $this->requiredLocalizedText(255),
            'description' => $this->requiredLocalizedText(),
            'destination_id' => 'required|exists:destinations,id',
            'price' => 'required|numeric|min:0',
            'duration_days' => 'required|integer|min:1',
            'capacity' => 'required|integer|min:1',
            'meeting_point' => $this->requiredLocalizedText(255),
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
        ]);

        $validated = $this->normalizeImageUrls($validated);
        $validated['status'] = 'pending';
        $tour = $professional->tours()->create($validated);

        return (new TourResource($tour->load(['destination', 'professional'])))
            ->response()
            ->setStatusCode(201);
    }

    public function updateTour(Request $request, $tourId)
    {
        try {
            $professional = auth()->user()->professional;

            if (! $professional) {
                return response()->json([
                    'message' => 'Professional profile not found',
                ], 404);
            }

            if (! $professional->isVerified()) {
                return response()->json([
                    'message' => 'Professional verification is required before editing tours.',
                ], 403);
            }

            $tour = $professional->tours()->findOrFail($tourId);

            $validated = $request->validate([
                'title' => $this->sometimesLocalizedText(255),
                'description' => $this->sometimesLocalizedText(),
                'destination_id' => 'sometimes|exists:destinations,id',
                'price' => 'sometimes|numeric|min:0',
                'duration' => 'sometimes|integer|min:1',
                'duration_days' => 'sometimes|integer|min:1',
                'capacity' => 'sometimes|integer|min:1',
                'meeting_point' => $this->sometimesLocalizedText(255),
                'latitude' => 'nullable|numeric|between:-90,90',
                'longitude' => 'nullable|numeric|between:-180,180',
                'image_url' => 'nullable|url',
                'image_urls' => 'nullable|array',
                'image_urls.*' => 'url',
            ]);

            $validated = $this->normalizeImageUrls($validated);

            // Any customer-facing listing edit must return to admin review.
            $materialFields = ['title', 'description', 'price', 'capacity', 'destination_id', 'duration', 'duration_days', 'meeting_point', 'latitude', 'longitude', 'image_url', 'image_urls'];
            $hasMaterialChange = count(array_intersect(array_keys($validated), $materialFields)) > 0;

            if ($hasMaterialChange) {
                $validated['status'] = 'pending';
                $validated['is_available'] = false;
            }

            $tour->update($validated);

            return new TourResource($tour->fresh()->load(['destination', 'professional']));
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Tour not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update tour');
        }
    }

    public function deleteTour($tourId)
    {
        try {
            $professional = auth()->user()->professional;

            if (! $professional) {
                return response()->json([
                    'message' => 'Professional profile not found',
                ], 404);
            }

            $tour = $professional->tours()->findOrFail($tourId);

            if ($tour->bookings()->whereIn('status', Booking::ACTIVE_STATUSES)->exists()) {
                $tour->update([
                    'status' => 'inactive',
                    'is_available' => false,
                ]);

                return new TourResource($tour->fresh()->load(['destination', 'professional']));
            }

            $tour->delete();

            return response()->noContent();
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Tour not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to delete tour');
        }
    }

    // Profile Verification (Basic Implementation)
    public function submitVerification(Request $request)
    {
        try {
            $validated = $request->validate([
                'document' => 'required|file|mimes:pdf,jpg,png|max:2048',
                'license_number' => 'required|string|max:50',
            ]);

            $professional = auth()->user()->professional;

            if (! $professional) {
                return response()->json([
                    'message' => 'Professional profile not found',
                ], 404);
            }

            $documentPath = $request->file('document')->store('professional-docs', 'public');

            $professional->update([
                'license_number' => $request->license_number,
                'verification_status' => 'pending',
                'verification_document' => $documentPath,
            ]);

            return new ProfessionalResource($professional->fresh()->load('user'));
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to submit verification');
        }
    }

    // Schedule Management
    public function updateSchedule(Request $request)
    {
        try {
            $validated = $request->validate([
                'schedule' => 'required|array',
                'schedule.*.day' => 'required|string|in:monday,tuesday,wednesday,thursday,friday,saturday,sunday',
                'schedule.*.hours' => 'required|string',
            ]);

            $professional = auth()->user()->professional;

            if (! $professional) {
                return response()->json([
                    'message' => 'Professional profile not found',
                ], 404);
            }

            $professional->update([
                'schedule' => $validated['schedule'],
            ]);

            return new ProfessionalResource($professional->fresh()->load('user'));
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update schedule');
        }
    }
}
