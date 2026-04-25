<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class RestaurantResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'destination' => new DestinationResource($this->whenLoaded('destination')),
            'profile' => [
                'name' => $this->name,
                'type' => $this->type,
                'cuisine' => $this->whenLoaded('cuisineTypes')
            ],
            'operation' => [
                'license' => $this->when($request->user()->hasRole('admin'), $request->license_number),
                'contact' => $this->phone
            ],
            'media' => [
                'featured_image' => $this->image_url,
                'menu_photos' => $this->whenLoaded('menus')
            ],
            'tags' => TagResource::collection($this->whenLoaded('tags'))
        ];
    }
}

