<?php

namespace Tests\Feature;

use Tests\TestCase;

class CorsTest extends TestCase
{
    public function test_vite_dev_origin_can_preflight_api_requests(): void
    {
        $this
            ->withHeaders([
                'Origin' => 'http://localhost:8080',
                'Access-Control-Request-Method' => 'GET',
                'Access-Control-Request-Headers' => 'content-type',
            ])
            ->options('/api/destinations')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:8080');
    }
}
