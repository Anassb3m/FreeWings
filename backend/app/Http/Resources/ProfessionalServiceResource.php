<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ProfessionalServiceResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'professional' => new ProfessionalResource($this->whenLoaded('professional')),
            'type' => $this->type,
            'details' => [
                'name' => $this->name,
                'description' => $this->description,
                'price_range' => [
                    'min' => $this->price_range->min,
                    'max' => $this->price_range->max,
                ],
                'license' => $this->license_number,
            ],
            'contact' => [
                'company' => $this->company_name,
                'phone' => $this->phone,
            ],
            'preferences' => $this->preferences,
            'tags' => TagResource::collection($this->whenLoaded('tags')),
        ];
    }
}
