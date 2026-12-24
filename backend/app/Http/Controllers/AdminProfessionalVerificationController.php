<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProfessionalResource;
use App\Models\Professional;
use Illuminate\Http\Request;

class AdminProfessionalVerificationController extends Controller
{
    public function pending(Request $request)
    {
        $professionals = Professional::query()
            ->where('verification_status', 'pending')
            ->with('user')
            ->latest()
            ->paginate((int) $request->integer('per_page', 20));

        return ProfessionalResource::collection($professionals);
    }

    public function approve(Request $request, string $id)
    {
        $professional = Professional::with('user')->findOrFail($id);

        if ($professional->verification_status === 'verified') {
            return new ProfessionalResource($professional);
        }

        $professional->update(['verification_status' => 'verified']);
        $this->auditAdminAction(
            $request,
            'professional_verification_approval',
            $professional,
            'approved',
            'Approved professional verification'
        );

        return new ProfessionalResource($professional->fresh()->load('user'));
    }

    public function reject(Request $request, string $id)
    {
        $professional = Professional::with('user')->findOrFail($id);

        if ($professional->verification_status === 'rejected') {
            return new ProfessionalResource($professional);
        }

        $professional->update(['verification_status' => 'rejected']);
        $professional->tours()
            ->whereIn('status', ['active', 'pending'])
            ->update([
                'status' => 'rejected',
                'is_available' => false,
            ]);

        $this->auditAdminAction(
            $request,
            'professional_verification_rejection',
            $professional,
            'rejected',
            'Rejected professional verification'
        );

        return new ProfessionalResource($professional->fresh()->load('user'));
    }
}
