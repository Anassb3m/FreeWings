<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ProfessionalProfileResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'user_id' => $this->user_id,
            'credentials' => [
                'company' => $this->company_name,
                'license' => $this->when(
                    $request->routeIs('admin.*'),
                    $this->license_number
                ),
            ],
            'contact' => [
                'verified' => ! is_null($this->email_verified_at),
                'phone' => $this->phone,
            ],
            'preferences' => $this->preferences,
            'stats' => [
                'services' => $this->services_count,
                'reviews' => $this->reviews_count,
            ],
            'last_updated' => $this->updated_at->diffForHumans(),
        ];
    }
}
