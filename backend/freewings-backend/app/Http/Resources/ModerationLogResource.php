<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ModerationLogResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'admin' => $this->whenLoaded('admin', fn() => [
                'id' => $this->admin_id,
                'name' => $this->admin->name
            ]),
            'action' => $this->action,
            'target' => [
                'type' => $this->moderatable_type,
                'id' => $this->moderatable_id
            ],
            'details' => [
                'reason' => $this->reason,
                'ip' => $this->ip_address,
                'device' => $this->user_agent
            ],
            'created_at' => $this->created_at->toIso8601String()
        ];
    }
}
