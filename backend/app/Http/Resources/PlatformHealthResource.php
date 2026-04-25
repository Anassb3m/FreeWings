<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class PlatformHealthResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'load' => round($this['load'], 2),
            'memory' => $this->formatBytes($this['memory']),
            'storage' => $this->formatBytes($this['storage'])
        ];
    }

    protected function formatBytes($bytes): string
    {
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $i = floor(log($bytes, 1024));
        return round($bytes/pow(1024, $i), 2).' '.$units[$i];
    }
}
