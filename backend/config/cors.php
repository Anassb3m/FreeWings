<?php

$configuredOrigins = array_filter(array_map(
    'trim',
    explode(',', env('CORS_ALLOWED_ORIGINS', env('FRONTEND_URL', 'http://localhost:8080')))
));

$appEnvironment = env('APP_ENV', 'production');

$localOrigins = in_array($appEnvironment, ['local', 'testing'], true)
    ? [
        'http://localhost:5173',
        'http://localhost:8080',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:8080',
    ]
    : [];

return [

    'paths' => [
        'api/*',
        'login',
        'logout',
        'sanctum/csrf-cookie',
        'register',
        'user',
    ],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_unique(array_filter([
        ...$configuredOrigins,
        ...$localOrigins,
    ]))),

    'allowed_origins_patterns' => [
        '/^https?:\/\/([a-z0-9-]+\.)*'.str_replace('.', '\.', env('APP_DOMAIN', 'localhost')).'$/',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['X-Request-Id'],

    'max_age' => 86400,

    'supports_credentials' => true,

];
