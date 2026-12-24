<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProfessionalResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $requestUser = $request->user();
        $canViewVerificationDetails = $requestUser
            && ($requestUser->isAdmin() || $requestUser->id === $this->user_id);

        return [
            'id' => $this->id,
            'user' => new UserResource($this->whenLoaded('user')),
            'company_name' => $this->company_name,
            'professional_type' => $this->professional_type,
            'verification_status' => $this->verification_status,
            'license_number' => $this->when($canViewVerificationDetails, $this->license_number),
            'verification_document' => $this->when($canViewVerificationDetails, $this->verification_document),
            'schedule' => $this->schedule,
            'tours' => TourResource::collection($this->whenLoaded('tours')),
            'services' => $this->whenLoaded('services'),
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
