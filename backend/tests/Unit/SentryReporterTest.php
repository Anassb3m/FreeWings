<?php

namespace Tests\Unit;

use App\Services\SentryReporter;
use Exception;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SentryReporterTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'observability.sentry.enabled' => true,
            'observability.sentry.dsn' => 'https://public-key@sentry.example.com/12345',
            'observability.sentry.client_event_forwarding' => true,
            'observability.sentry.timeout_seconds' => 1,
            'observability.apm.enabled' => true,
            'observability.apm.transaction_sample_rate' => 1,
            'observability.apm.slow_transaction_ms' => 1000,
            'observability.release' => 'test-release',
            'observability.environment' => 'testing',
        ]);
    }

    public function test_exception_capture_posts_sentry_envelope_without_sensitive_context(): void
    {
        Http::fake([
            'sentry.example.com/*' => Http::response('', 200),
        ]);

        $eventId = app(SentryReporter::class)->captureException(new Exception('checkout failed'), [
            'request_id' => 'fw-sentry-test',
            'user_role' => 'traveler',
            'token' => 'secret-token',
        ]);

        $this->assertNotNull($eventId);

        Http::assertSent(function ($request): bool {
            $body = (string) $request->body();

            return str_contains($request->url(), '/api/12345/envelope/')
                && str_contains($request->url(), 'sentry_key=public-key')
                && str_contains($body, '"logger":"freewings.backend"')
                && str_contains($body, '"message":"checkout failed"')
                && str_contains($body, '"request_id":"fw-sentry-test"')
                && ! str_contains($body, 'secret-token');
        });
    }

    public function test_client_event_capture_uses_frontend_logger(): void
    {
        Http::fake([
            'sentry.example.com/*' => Http::response('', 200),
        ]);

        app(SentryReporter::class)->captureClientEvent([
            'event_id' => 'fw-web-event-1',
            'type' => 'frontend_error',
            'severity' => 'critical',
            'message' => 'Dashboard crashed',
            'request_id' => 'fw-client-request',
            'email' => 'traveler@example.test',
        ]);

        Http::assertSent(function ($request): bool {
            $body = (string) $request->body();

            return str_contains($body, '"logger":"freewings.frontend"')
                && str_contains($body, '"level":"fatal"')
                && str_contains($body, '"message":"Dashboard crashed"')
                && ! str_contains($body, 'traveler@example.test');
        });
    }

    public function test_transaction_capture_sends_apm_envelope_when_sampled(): void
    {
        Http::fake([
            'sentry.example.com/*' => Http::response('', 200),
        ]);

        app(SentryReporter::class)->captureTransaction([
            'request_id' => 'fw-apm-request',
            'method' => 'GET',
            'path' => '/api/hotels',
            'status' => 200,
            'duration_ms' => 240,
            'memory_peak_mb' => 24.5,
        ]);

        Http::assertSent(function ($request): bool {
            $body = (string) $request->body();

            return str_contains($body, '"type":"transaction"')
                && str_contains($body, '"transaction":"GET /api/hotels"')
                && str_contains($body, '"http.server.duration"')
                && str_contains($body, '"request_id":"fw-apm-request"');
        });
    }

    public function test_reporter_noops_without_valid_dsn(): void
    {
        config(['observability.sentry.dsn' => null]);
        Http::fake();

        $this->assertNull(app(SentryReporter::class)->captureException(new Exception('ignored')));
        Http::assertNothingSent();
    }
}
