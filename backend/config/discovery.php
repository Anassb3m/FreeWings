<?php

return [
    'engine' => env('DISCOVERY_SEARCH_ENGINE', env('SCOUT_DRIVER', 'database')),

    'per_type_default' => env('DISCOVERY_PER_TYPE_DEFAULT', 24),
    'database_fetch_multiplier' => env('DISCOVERY_DATABASE_FETCH_MULTIPLIER', 6),
    'database_fetch_max' => env('DISCOVERY_DATABASE_FETCH_MAX', 360),
    'cluster_precision' => env('DISCOVERY_CLUSTER_PRECISION', 3),
    'meilisearch' => [
        'host' => env('MEILISEARCH_HOST', 'http://127.0.0.1:7700'),
        'key' => env('MEILISEARCH_KEY'),
        'index' => env('MEILISEARCH_DISCOVERY_INDEX', 'freewings_marketplace'),
        'search_limit_multiplier' => env('MEILISEARCH_DISCOVERY_LIMIT_MULTIPLIER', 3),
    ],

    'types' => [
        'destinations' => 'destination',
        'hotels' => 'hotel',
        'tours' => 'tour',
    ],
];
