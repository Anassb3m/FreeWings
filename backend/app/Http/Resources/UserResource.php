<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->when(
                $request->user()?->id === $this->id || $request->user()?->isAdmin(),
                $this->email
            ),
            'role' => $this->role,
            'avatar' => $this->avatar,
            'meta' => $this->meta,
            'profile' => $this->whenLoaded('profile', function () {
                return [
                    'avatar' => $this->profile->avatar ?? null,
                    'bio' => $this->profile->bio ?? null,
                    'website' => $this->profile->website ?? null,
                ];
            }),
            'professional' => ProfessionalResource::make($this->whenLoaded('professional')),
            'reviews' => ReviewResource::collection($this->whenLoaded('reviews')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
