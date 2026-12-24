<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class AmenityResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'icon' => asset("storage/icons/{$this->icon}"),
            'category' => $this->category,
            'is_featured' => (bool) $this->is_featured,
        ];
    }
}
