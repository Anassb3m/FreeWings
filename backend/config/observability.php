<?php

return [
    'release' => env('APP_RELEASE', env('SOURCE_VERSION')),
    'environment' => env('OBSERVABILITY_ENVIRONMENT', env('APP_ENV', 'local')),

    'sentry' => [
        'enabled' => env('SENTRY_ENABLED', true),
        'dsn' => env('SENTRY_LARAVEL_DSN', env('SENTRY_DSN')),
        'client_event_forwarding' => env('SENTRY_FORWARD_CLIENT_EVENTS', true),
        'send_default_pii' => false,
        'timeout_seconds' => (float) env('SENTRY_TIMEOUT_SECONDS', 1.5),
        'allow_missing_in_production' => env('SENTRY_ALLOW_MISSING_DSN_IN_PRODUCTION', false),
    ],

    'apm' => [
        'enabled' => env('APM_ENABLED', true),
        'transaction_sample_rate' => (float) env(
            'APM_TRANSACTION_SAMPLE_RATE',
            env('APP_ENV') === 'production' ? 0.05 : 0.0
        ),
        'slow_transaction_ms' => (int) env('APM_SLOW_TRANSACTION_MS', 1000),
    ],

    'http' => [
        'enabled' => env('HTTP_TELEMETRY_ENABLED', true),
        'sample_rate' => (float) env(
            'HTTP_TELEMETRY_SAMPLE_RATE',
            env('APP_ENV') === 'production' ? 0.10 : 0.0
        ),
        'slow_request_ms' => (int) env('HTTP_TELEMETRY_SLOW_REQUEST_MS', 750),
        'log_successes' => env('HTTP_TELEMETRY_LOG_SUCCESSES', false),
        'ignore_paths' => [
            'api/health',
        ],
    ],
];
