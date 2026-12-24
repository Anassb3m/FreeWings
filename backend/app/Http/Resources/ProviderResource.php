<?php

// app/Http/Resources/ProviderResource.php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ProviderResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'company_name' => $this->company_name,
            'contact' => [
                'email' => $this->email,
                'phone' => $this->phone,
                'emergency_contact' => $this->when(
                    auth()->user()->role === 'admin',
                    $this->emergency_phone
                ),
            ],
            'service_types' => $this->services,
        ];
    }
}
