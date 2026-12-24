<?php

return [
    'default' => env('APP_LOCALE', 'en'),
    'fallback' => env('APP_FALLBACK_LOCALE', 'en'),
    'supported' => array_values(array_filter(array_map('trim', explode(',', env('SUPPORTED_LOCALES', 'en,fr,ar,es'))))),
    'rtl' => ['ar'],
];
