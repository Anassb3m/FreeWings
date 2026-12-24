<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class ClientTelemetryTest extends TestCase
{
    public function test_public_client_event_endpoint_logs_sanitized_payload(): void
    {
        Log::spy();

        $this->withHeader('X-Request-Id', 'fw-client-event-123')
            ->postJson('/api/client-events', [
                'event_id' => 'fw-web-test-event',
                'type' => 'frontend_error',
                'severity' => 'error',
                'message' => 'Dashboard render failed',
                'stack' => 'Error: Dashboard render failed',
                'component_stack' => 'in Dashboard',
                'url' => 'https://freewings.ma/user',
                'metadata' => [
                    'route' => '/user',
                    'email' => 'traveler@example.com',
                    'token' => 'secret-token',
                    'viewport' => '390x844',
                ],
            ])
            ->assertAccepted()
            ->assertJsonPath('event_id', 'fw-web-test-event')
            ->assertJsonPath('request_id', 'fw-client-event-123');

        Log::shouldHaveReceived('error')
            ->with('client_event_reported', \Mockery::on(function (array $context): bool {
                return $context['event_id'] === 'fw-web-test-event'
                    && $context['request_id'] === 'fw-client-event-123'
                    && $context['type'] === 'frontend_error'
                    && $context['metadata']['route'] === '/user'
                    && $context['metadata']['viewport'] === '390x844'
                    && ! array_key_exists('email', $context['metadata'])
                    && ! array_key_exists('token', $context['metadata']);
            }));
    }

    public function test_client_event_endpoint_rejects_invalid_event_type(): void
    {
        $this->postJson('/api/client-events', [
            'type' => 'raw_payload_dump',
            'message' => 'bad event',
        ])->assertUnprocessable();
    }
}
