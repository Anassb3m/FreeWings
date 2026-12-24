<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ModerationLogResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'action_type' => $this->action_type,
            'status' => $this->status,
            'moderator' => $this->whenLoaded('moderator', fn () => [
                'id' => $this->moderator->id,
                'name' => $this->moderator->name,
                'email' => $this->moderator->email,
            ]),
            'target' => [
                'type' => $this->target_type,
                'id' => $this->target_id,
            ],
            'notes' => $this->notes,
            'ip_address' => $this->ip_address,
            'user_agent' => $this->user_agent,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
