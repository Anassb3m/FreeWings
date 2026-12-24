<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use RuntimeException;
use Tests\TestCase;

class RequestTelemetryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'observability.http.enabled' => true,
            'observability.http.ignore_paths' => [],
            'observability.http.log_successes' => true,
            'observability.http.sample_rate' => 1,
            'observability.http.slow_request_ms' => 500,
        ]);
    }

    public function test_successful_api_request_is_logged_with_request_context(): void
    {
        Log::spy();

        $this->withHeader('X-Request-Id', 'fw-telemetry-ok-123')
            ->getJson('/api/health')
            ->assertOk();

        Log::shouldHaveReceived('info')
            ->once()
            ->with('http_request_completed', \Mockery::on(function (array $context): bool {
                return $context['request_id'] === 'fw-telemetry-ok-123'
                    && $context['method'] === 'GET'
                    && $context['path'] === '/api/health'
                    && $context['status'] === 200
                    && is_numeric($context['duration_ms'])
                    && array_key_exists('ip_hash', $context)
                    && ! array_key_exists('email', $context)
                    && ! array_key_exists('authorization', $context);
            }));
    }

    public function test_slow_api_request_is_promoted_to_warning(): void
    {
        Log::spy();
        config(['observability.http.slow_request_ms' => 0]);

        $this->withHeader('X-Request-Id', 'fw-telemetry-slow-123')
            ->getJson('/api/health')
            ->assertOk();

        Log::shouldHaveReceived('warning')
            ->once()
            ->with('http_request_degraded', \Mockery::on(
                fn (array $context): bool => $context['request_id'] === 'fw-telemetry-slow-123'
                    && $context['status'] === 200
                    && $context['slow'] === true
            ));
    }

    public function test_server_error_request_is_logged_with_exception_class_and_request_id(): void
    {
        Route::get('/api/telemetry-error', function () {
            throw new RuntimeException('simulated upstream outage');
        });

        Log::spy();

        $this->withHeader('X-Request-Id', 'fw-telemetry-error-123')
            ->getJson('/api/telemetry-error')
            ->assertStatus(500);

        Log::shouldHaveReceived('error')
            ->with('http_request_failed', \Mockery::on(
                fn (array $context): bool => $context['request_id'] === 'fw-telemetry-error-123'
                    && $context['path'] === '/api/telemetry-error'
                    && $context['status'] === 500
                    && ($context['exception_class'] ?? null) === RuntimeException::class
            ));
    }
}
