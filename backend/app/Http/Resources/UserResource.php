<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'profile' => [
                'name' => $this->name,
                'avatar' => $this->avatar_url,
                'joined_at' => $this->created_at->format('M Y')
            ],
            'credentials' => $this->when(
                $request->user()?->id === $this->id, // Only show to owner
                [
                    'email' => $this->email,
                    'phone' => $this->phone
                ]
            ),
            'stats' => [
                'reviews' => $this->reviews_count,
                'bookings' => $this->bookings_count
            ]
        ];
    }
}

