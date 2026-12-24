<?php

namespace App\Http\Middleware;

use App\Services\SentryReporter;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class RequestTelemetry
{
    public function __construct(private readonly SentryReporter $sentry) {}

    public function handle(Request $request, Closure $next): Response
    {
        $started = microtime(true);

        try {
            $response = $next($request);
        } catch (Throwable $exception) {
            $this->record($request, null, $started, $exception);

            throw $exception;
        }

        $this->record($request, $response, $started);

        return $response;
    }

    private function record(Request $request, ?Response $response, float $started, ?Throwable $exception = null): void
    {
        if (! (bool) config('observability.http.enabled', true)) {
            return;
        }

        $durationMs = round((microtime(true) - $started) * 1000, 2);
        $status = $response?->getStatusCode() ?? 500;
        $isSlow = $durationMs >= (int) config('observability.http.slow_request_ms', 750);
        $isError = $status >= 500 || $exception !== null;
        $isWarning = $status >= 400 || $isSlow;

        if (! $this->shouldRecord($request, $isError, $isWarning)) {
            return;
        }

        $context = [
            'request_id' => $request->attributes->get('request_id'),
            'method' => $request->method(),
            'path' => '/'.$request->path(),
            'route' => $request->route()?->getName(),
            'action' => $this->routeAction($request),
            'status' => $status,
            'duration_ms' => $durationMs,
            'slow' => $isSlow,
            'user_id' => $request->user()?->getAuthIdentifier(),
            'user_role' => $request->user()?->role,
            'ip_hash' => hash('sha256', (string) $request->ip()),
            'query_keys' => array_values(array_keys($request->query())),
            'request_bytes' => (int) $request->headers->get('Content-Length', 0),
            'memory_peak_mb' => round(memory_get_peak_usage(true) / 1048576, 2),
        ];

        $exceptionClass = $exception ? $exception::class : $request->attributes->get('exception_class');

        if ($exceptionClass) {
            $context['exception_class'] = $exceptionClass;
        }

        match (true) {
            $isError => Log::error('http_request_failed', $context),
            $isWarning => Log::warning('http_request_degraded', $context),
            default => Log::info('http_request_completed', $context),
        };

        $this->sentry->captureTransaction($context);
    }

    private function shouldRecord(Request $request, bool $isError, bool $isWarning): bool
    {
        if ($isError || $isWarning || (bool) config('observability.http.log_successes', false)) {
            return ! $this->isIgnoredPath($request) || $isError || $isWarning;
        }

        $sampleRate = max(0, min(1, (float) config('observability.http.sample_rate', 0)));

        return $sampleRate > 0
            && random_int(1, 10000) <= (int) round($sampleRate * 10000)
            && ! $this->isIgnoredPath($request);
    }

    private function isIgnoredPath(Request $request): bool
    {
        $path = $request->path();

        return collect(config('observability.http.ignore_paths', []))
            ->contains(fn (string $pattern): bool => Str::is($pattern, $path));
    }

    private function routeAction(Request $request): ?string
    {
        $action = $request->route()?->getActionName();

        return $action && $action !== 'Closure' ? $action : null;
    }
}
