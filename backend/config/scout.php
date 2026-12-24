<?php

return [
    'driver' => env('SCOUT_DRIVER', 'database'),
    'prefix' => env('SCOUT_PREFIX', ''),
    'queue' => env('SCOUT_QUEUE', false),
    'after_commit' => env('SCOUT_AFTER_COMMIT', false),
    'chunk' => [
        'searchable' => 500,
        'unsearchable' => 500,
    ],
    'soft_delete' => false,
    'identify' => env('SCOUT_IDENTIFY', false),
    'algolia' => [
        'id' => env('ALGOLIA_APP_ID', ''),
        'secret' => env('ALGOLIA_SECRET', ''),
        'index-settings' => [],
    ],
    'meilisearch' => [
        'host' => env('MEILISEARCH_HOST', 'http://localhost:7700'),
        'key' => env('MEILISEARCH_KEY'),
        'index-settings' => [
            env('SCOUT_DESTINATIONS_INDEX', 'freewings_destinations') => [
                'filterableAttributes' => ['id', 'region', 'category', 'rating', '_geo'],
                'sortableAttributes' => ['rating', '_geo'],
            ],
            env('SCOUT_HOTELS_INDEX', 'freewings_hotels') => [
                'filterableAttributes' => ['id', 'destination_id', 'status', 'stars', 'price', 'rating', '_geo'],
                'sortableAttributes' => ['price', 'rating', '_geo'],
            ],
            env('SCOUT_TOURS_INDEX', 'freewings_tours') => [
                'filterableAttributes' => ['id', 'destination_id', 'professional_id', 'status', 'is_available', 'price', 'rating', '_geo'],
                'sortableAttributes' => ['price', 'rating', '_geo'],
            ],
        ],
    ],
    'typesense' => [
        'client-settings' => [
            'api_key' => env('TYPESENSE_API_KEY', 'xyz'),
            'nodes' => [[
                'host' => env('TYPESENSE_HOST', 'localhost'),
                'port' => env('TYPESENSE_PORT', '8108'),
                'path' => env('TYPESENSE_PATH', ''),
                'protocol' => env('TYPESENSE_PROTOCOL', 'http'),
            ]],
            'nearest_node' => [
                'host' => env('TYPESENSE_HOST', 'localhost'),
                'port' => env('TYPESENSE_PORT', '8108'),
                'path' => env('TYPESENSE_PATH', ''),
                'protocol' => env('TYPESENSE_PROTOCOL', 'http'),
            ],
            'connection_timeout_seconds' => env('TYPESENSE_CONNECTION_TIMEOUT_SECONDS', 2),
            'healthcheck_interval_seconds' => env('TYPESENSE_HEALTHCHECK_INTERVAL_SECONDS', 30),
            'num_retries' => env('TYPESENSE_NUM_RETRIES', 3),
            'retry_interval_seconds' => env('TYPESENSE_RETRY_INTERVAL_SECONDS', 1),
        ],
        'model-settings' => [],
        'import_action' => env('TYPESENSE_IMPORT_ACTION', 'upsert'),
    ],
];
