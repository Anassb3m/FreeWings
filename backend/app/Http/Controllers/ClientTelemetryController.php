<?php

namespace App\Http\Controllers;

use App\Services\SentryReporter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ClientTelemetryController extends Controller
{
    public function __construct(private readonly SentryReporter $sentry) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_id' => ['nullable', 'string', 'max:120'],
            'type' => ['required', Rule::in(['frontend_error', 'unhandled_rejection', 'api_error', 'web_vital'])],
            'severity' => ['nullable', Rule::in(['info', 'warning', 'error', 'critical'])],
            'message' => ['required', 'string', 'max:500'],
            'stack' => ['nullable', 'string', 'max:4000'],
            'component_stack' => ['nullable', 'string', 'max:4000'],
            'url' => ['nullable', 'url', 'max:2048'],
            'user_agent' => ['nullable', 'string', 'max:500'],
            'metadata' => ['nullable', 'array'],
        ]);

        $severity = $validated['severity'] ?? 'error';
        $eventId = $validated['event_id'] ?? 'fw-client-'.Str::uuid();

        $context = [
            'event_id' => $eventId,
            'request_id' => $request->attributes->get('request_id'),
            'type' => $validated['type'],
            'severity' => $severity,
            'message' => $validated['message'],
            'stack' => $validated['stack'] ?? null,
            'component_stack' => $validated['component_stack'] ?? null,
            'url' => $validated['url'] ?? null,
            'user_agent' => $validated['user_agent'] ?? $request->userAgent(),
            'metadata' => $this->sanitizeMetadata($validated['metadata'] ?? []),
            'ip_hash' => hash('sha256', (string) $request->ip()),
        ];

        match ($severity) {
            'critical', 'error' => Log::error('client_event_reported', $context),
            'warning' => Log::warning('client_event_reported', $context),
            default => Log::info('client_event_reported', $context),
        };

        $sentryEventId = $this->sentry->captureClientEvent($context);

        return response()->json([
            'message' => 'Client event accepted.',
            'event_id' => $eventId,
            'request_id' => $request->attributes->get('request_id'),
            'sentry_event_id' => $sentryEventId,
        ], 202);
    }

    private function sanitizeMetadata(array $metadata): array
    {
        $blocked = ['authorization', 'cookie', 'password', 'token', 'secret', 'card', 'pan', 'email'];

        return collect($metadata)
            ->reject(fn ($value, string $key): bool => Str::contains(Str::lower($key), $blocked))
            ->take(20)
            ->map(function ($value) {
                if (is_scalar($value) || $value === null) {
                    return Str::limit((string) $value, 300, '');
                }

                return '[structured]';
            })
            ->all();
    }
}
