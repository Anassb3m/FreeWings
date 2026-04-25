<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ProfessionalController extends Controller
{
    // Tour Management (Basic Implementation)
    public function listTours()
    {
        return response()->json([
            'tours' => auth()->user()->professional->tours()
                ->when(request('status'), fn($q, $status) => $q->where('status', $status))
                ->orderBy('created_at', 'desc')
                ->paginate(10)
        ]);
    }

    public function createTour(Request $request)
    {
        $professional = auth()->user()->professional;
        
        $tour = $professional->tours()->create(
            $request->validate([/* validation rules */])
        );
        
        return response()->json($tour, 201);
    }

    public function updateTour(Request $request, $tourId)
    {
        $tour = auth()->user()->professional->tours()->findOrFail($tourId);
        
        $tour->update($request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'status' => 'sometimes|in:active,cancelled'
        ]));

        return response()->json($tour);
    }

    public function deleteTour($tourId)
    {
        auth()->user()->professional->tours()->findOrFail($tourId)->delete();
        return response()->noContent();
    }

    // Profile Verification (Basic Implementation)
    public function submitVerification(Request $request)
    {
        $request->validate([
            'document' => 'required|file|mimes:pdf,jpg,png|max:2048',
            'license_number' => 'required|string|max:50'
        ]);

        $professional = auth()->user()->professional->firstOrNew();
        $professional->update([
            'license_number' => $request->license_number,
            'verification_status' => 'pending',
            'verification_document' => $request->file('document')->store('professional-docs')
        ]);

        return response()->json(['status' => 'Verification submitted']);
    }

    // Schedule Management
    public function updateSchedule(Request $request)
    {
        $validated = $request->validate([
            'schedule' => 'required|array',
            'schedule.*.day' => 'required|string|in:mon,tue,wed,thu,fri,sat,sun',
            'schedule.*.hours' => 'required|string|regex:/^\d{1,2}:\d{2}-\d{1,2}:\d{2}$/'
        ]);

        auth()->user()->professional->update([
            'schedule' => $validated['schedule']
        ]);

        return response()->json(auth()->user()->professional->schedule);
    }
}


