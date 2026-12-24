<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'admin_name' => env('ADMIN_NAME', 'System Administrator'),
    'admin_email' => env('ADMIN_EMAIL', 'admin@example.com'),
    'admin_password' => env('ADMIN_PASSWORD'),

    'cmi' => [
        'environment' => env('CMI_ENVIRONMENT', env('APP_ENV') === 'production' ? 'production' : 'mock'),
        'certification_enabled' => env('CMI_CERTIFICATION_ENABLED', false),
        'client_id' => env('CMI_CLIENT_ID'),
        'store_key' => env('CMI_STORE_KEY'),
        'gateway_url' => env('CMI_GATEWAY_URL', 'https://payment.cmi.co.ma/fim/est3Dgate'),
        'ok_url' => env('CMI_OK_URL', env('FRONTEND_URL', 'http://localhost:8080').'/payment/cmi/success'),
        'fail_url' => env('CMI_FAIL_URL', env('FRONTEND_URL', 'http://localhost:8080').'/payment/cmi/failure'),
        'callback_url' => env('CMI_CALLBACK_URL', env('APP_URL', 'http://localhost:8000').'/api/payments/cmi/callback'),
        'transaction_type' => env('CMI_TRANSACTION_TYPE', 'Auth'),
        'currency' => env('CMI_CURRENCY', '504'),
        'store_type' => env('CMI_STORE_TYPE', '3D_PAY_HOSTING'),
        'lang' => env('CMI_LANG', 'fr'),
        'production_gateway_host' => env('CMI_PRODUCTION_GATEWAY_HOST', 'payment.cmi.co.ma'),
    ],

    'mailgun' => [
        'domain' => env('MAILGUN_DOMAIN'),
        'secret' => env('MAILGUN_SECRET'),
        'endpoint' => env('MAILGUN_ENDPOINT', 'api.mailgun.net'),
        'scheme' => 'https',
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

];
