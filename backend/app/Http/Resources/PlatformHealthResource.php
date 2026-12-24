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
            'storage' => $this->formatBytes($this['storage']),
        ];
    }

    protected function formatBytes($bytes): string
    {
        $bytes = max(0, (float) $bytes);

        if ($bytes < 1) {
            return '0 B';
        }

        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $i = min(count($units) - 1, (int) floor(log($bytes, 1024)));

        return round($bytes / pow(1024, $i), 2).' '.$units[$i];
    }
}
