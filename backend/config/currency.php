<?php

return [
    'base' => env('CURRENCY_BASE', 'MAD'),
    'supported' => array_values(array_filter(array_map('trim', explode(',', env('SUPPORTED_CURRENCIES', 'MAD,EUR,USD,GBP'))))),
    'fallback_rates' => [
        'MAD' => 1.0,
        'EUR' => (float) env('CURRENCY_FALLBACK_EUR', 0.092),
        'USD' => (float) env('CURRENCY_FALLBACK_USD', 0.1),
        'GBP' => (float) env('CURRENCY_FALLBACK_GBP', 0.078),
    ],
    'open_exchange_rates' => [
        'app_id' => env('OPENEXCHANGERATES_APP_ID'),
        'endpoint' => env('OPENEXCHANGERATES_ENDPOINT', 'https://openexchangerates.org/api/latest.json'),
        'source_base' => env('OPENEXCHANGERATES_BASE', 'USD'),
        'timeout_seconds' => (float) env('OPENEXCHANGERATES_TIMEOUT_SECONDS', 8),
    ],
];
