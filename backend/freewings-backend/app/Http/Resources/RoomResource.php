<?php

// app/Http/Resources/RoomResource.php
namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class RoomResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'capacity' => $this->capacity,
            'price' => [
                'base' => $this->base_price,
                'tax' => $this->tax_amount,
                'total' => $this->total_price
            ],
            'amenities' => AmenityResource::collection($this->whenLoaded('amenities'))
        ];
    }
}

