<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class SentryReporter
{
    public function configured(): bool
    {
        return (bool) config('observability.sentry.enabled', true)
            && filled(config('observability.sentry.dsn'))
            && $this->dsnParts() !== null;
    }

    public function captureException(Throwable $exception, array $context = [], ?Request $request = null): ?string
    {
        if (! $this->configured()) {
            return null;
        }

        $eventId = $this->eventId();
        $this->sendEnvelope($eventId, 'event', [
            'event_id' => $eventId,
            'level' => 'error',
            'platform' => 'php',
            'logger' => 'freewings.backend',
            'timestamp' => now()->toISOString(),
            'environment' => config('observability.environment'),
            'release' => config('observability.release'),
            'message' => $exception->getMessage(),
            'exception' => [
                'values' => [[
                    'type' => $exception::class,
                    'value' => $exception->getMessage(),
                    'module' => $exception::class,
                    'stacktrace' => [
                        'frames' => $this->stackFrames($exception),
                    ],
                ]],
            ],
            'request' => $this->requestPayload($request),
            'tags' => $this->tags($context),
            'contexts' => [
                'freewings' => $this->safeContext($context),
            ],
        ]);

        return $eventId;
    }

    public function captureClientEvent(array $event): ?string
    {
        if (! $this->configured() || ! (bool) config('observability.sentry.client_event_forwarding', true)) {
            return null;
        }

        $eventId = $this->eventId((string) ($event['event_id'] ?? ''));
        $this->sendEnvelope($eventId, 'event', [
            'event_id' => $eventId,
            'level' => $this->sentryLevel((string) ($event['severity'] ?? 'error')),
            'platform' => 'javascript',
            'logger' => 'freewings.frontend',
            'timestamp' => now()->toISOString(),
            'environment' => config('observability.environment'),
            'release' => config('observability.release'),
            'message' => (string) ($event['message'] ?? 'Client event'),
            'tags' => [
                'client_event_type' => (string) ($event['type'] ?? 'frontend_event'),
                'request_id' => (string) ($event['request_id'] ?? ''),
            ],
            'extra' => $this->safeContext($event),
        ]);

        return $eventId;
    }

    public function captureTransaction(array $context): ?string
    {
        if (! $this->configured() || ! (bool) config('observability.apm.enabled', true)) {
            return null;
        }

        $durationMs = (float) ($context['duration_ms'] ?? 0);
        $isSlow = $durationMs >= (int) config('observability.apm.slow_transaction_ms', 1000);

        if (! $isSlow && ! $this->sampled((float) config('observability.apm.transaction_sample_rate', 0))) {
            return null;
        }

        $eventId = $this->eventId();
        $started = now()->subMilliseconds((int) round($durationMs));
        $this->sendEnvelope($eventId, 'transaction', [
            'event_id' => $eventId,
            'type' => 'transaction',
            'transaction' => trim(($context['method'] ?? 'GET').' '.($context['path'] ?? '/')),
            'start_timestamp' => $started->toISOString(),
            'timestamp' => now()->toISOString(),
            'platform' => 'php',
            'environment' => config('observability.environment'),
            'release' => config('observability.release'),
            'contexts' => [
                'trace' => [
                    'trace_id' => $eventId,
                    'span_id' => substr($eventId, 0, 16),
                    'op' => 'http.server',
                    'status' => (string) ($context['status'] ?? ''),
                ],
                'freewings' => $this->safeContext($context),
            ],
            'tags' => [
                'request_id' => (string) ($context['request_id'] ?? ''),
                'status' => (string) ($context['status'] ?? ''),
                'slow' => $isSlow ? 'true' : 'false',
            ],
            'measurements' => [
                'http.server.duration' => ['value' => $durationMs, 'unit' => 'millisecond'],
                'memory.peak' => ['value' => (float) ($context['memory_peak_mb'] ?? 0), 'unit' => 'megabyte'],
            ],
        ]);

        return $eventId;
    }

    public function status(): array
    {
        return [
            'enabled' => (bool) config('observability.sentry.enabled', true),
            'configured' => $this->configured(),
            'environment' => config('observability.environment'),
            'release' => config('observability.release'),
            'client_event_forwarding' => (bool) config('observability.sentry.client_event_forwarding', true),
            'apm_enabled' => (bool) config('observability.apm.enabled', true),
            'transaction_sample_rate' => (float) config('observability.apm.transaction_sample_rate', 0),
            'slow_transaction_ms' => (int) config('observability.apm.slow_transaction_ms', 1000),
        ];
    }

    private function sendEnvelope(string $eventId, string $type, array $payload): void
    {
        $parts = $this->dsnParts();

        if (! $parts) {
            return;
        }

        $header = [
            'event_id' => $eventId,
            'dsn' => config('observability.sentry.dsn'),
            'sent_at' => now()->toISOString(),
            'sdk' => ['name' => 'freewings-laravel', 'version' => '1.0.0'],
        ];
        $item = ['type' => $type, 'content_type' => 'application/json'];
        $body = json_encode($header)."\n".json_encode($item)."\n".json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        try {
            $endpoint = $parts['endpoint'].'?'.http_build_query([
                'sentry_key' => $parts['public_key'],
                'sentry_version' => '7',
                'sentry_client' => 'freewings-laravel/1.0.0',
            ]);

            $response = Http::timeout((float) config('observability.sentry.timeout_seconds', 1.5))
                ->withBody($body, 'application/x-sentry-envelope')
                ->post($endpoint);

            if ($response->failed()) {
                Log::warning('sentry_envelope_delivery_rejected', [
                    'event_id' => $eventId,
                    'type' => $type,
                    'status' => $response->status(),
                ]);
            }
        } catch (Throwable $exception) {
            Log::warning('sentry_envelope_delivery_failed', [
                'event_id' => $eventId,
                'type' => $type,
                'message' => $exception->getMessage(),
            ]);
        }
    }

    private function dsnParts(): ?array
    {
        $dsn = (string) config('observability.sentry.dsn');
        $parts = parse_url($dsn);

        if (! $parts || empty($parts['scheme']) || empty($parts['host']) || empty($parts['user']) || empty($parts['path'])) {
            return null;
        }

        $path = trim($parts['path'], '/');
        $segments = explode('/', $path);
        $projectId = array_pop($segments);

        if (! $projectId) {
            return null;
        }

        $basePath = count($segments) ? '/'.implode('/', $segments) : '';
        $port = isset($parts['port']) ? ':'.$parts['port'] : '';

        return [
            'public_key' => $parts['user'],
            'project_id' => $projectId,
            'endpoint' => "{$parts['scheme']}://{$parts['host']}{$port}{$basePath}/api/{$projectId}/envelope/",
        ];
    }

    private function eventId(string $seed = ''): string
    {
        if ($seed !== '') {
            return substr(hash('sha256', $seed), 0, 32);
        }

        return str_replace('-', '', (string) Str::uuid());
    }

    private function sampled(float $rate): bool
    {
        $rate = max(0, min(1, $rate));

        return $rate > 0 && random_int(1, 10000) <= (int) round($rate * 10000);
    }

    private function requestPayload(?Request $request): ?array
    {
        if (! $request) {
            return null;
        }

        return [
            'method' => $request->method(),
            'url' => $request->fullUrlWithoutQuery(array_keys($request->query())),
            'headers' => [
                'User-Agent' => $request->userAgent(),
                'X-Request-Id' => $request->attributes->get('request_id'),
            ],
        ];
    }

    private function tags(array $context): array
    {
        return array_filter([
            'request_id' => Arr::get($context, 'request_id'),
            'user_role' => Arr::get($context, 'user_role'),
            'status' => Arr::get($context, 'status'),
        ], fn ($value) => $value !== null && $value !== '');
    }

    private function safeContext(array $context): array
    {
        $blocked = ['authorization', 'cookie', 'password', 'token', 'secret', 'card', 'pan', 'email'];

        return collect($context)
            ->reject(fn ($value, string $key): bool => Str::contains(Str::lower($key), $blocked))
            ->take(50)
            ->map(fn ($value, string $key) => $this->safeValue($key, $value))
            ->all();
    }

    private function safeValue(string $key, mixed $value): mixed
    {
        if (! is_scalar($value) && $value !== null) {
            return '[structured]';
        }

        if (Str::contains(Str::lower($key), 'url') && is_string($value)) {
            return $this->urlWithoutQuery($value);
        }

        return $value;
    }

    private function urlWithoutQuery(string $url): string
    {
        $parts = parse_url($url);

        if (! $parts || empty($parts['scheme']) || empty($parts['host'])) {
            return $url;
        }

        $port = isset($parts['port']) ? ':'.$parts['port'] : '';
        $path = $parts['path'] ?? '/';

        return "{$parts['scheme']}://{$parts['host']}{$port}{$path}";
    }

    private function stackFrames(Throwable $exception): array
    {
        return collect(array_reverse($exception->getTrace()))
            ->take(40)
            ->map(fn (array $frame): array => array_filter([
                'filename' => $frame['file'] ?? null,
                'function' => $frame['function'] ?? null,
                'module' => $frame['class'] ?? null,
                'lineno' => $frame['line'] ?? null,
            ], fn ($value) => $value !== null && $value !== ''))
            ->values()
            ->all();
    }

    private function sentryLevel(string $severity): string
    {
        return match ($severity) {
            'critical' => 'fatal',
            'warning' => 'warning',
            'info' => 'info',
            default => 'error',
        };
    }
}
