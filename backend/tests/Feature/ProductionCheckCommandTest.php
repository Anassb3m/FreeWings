<?php

namespace Tests\Feature;

use Tests\TestCase;

class ProductionCheckCommandTest extends TestCase
{
    public function test_production_check_skips_non_production_environment(): void
    {
        config(['app.env' => 'local']);

        $this->artisan('app:production-check')
            ->expectsOutput('Production check skipped because APP_ENV is not production.')
            ->assertSuccessful();
    }

    public function test_production_check_passes_for_safe_production_config(): void
    {
        $this->configureProduction([
            'app.key' => 'base64:'.str_repeat('A', 44),
            'app.debug' => false,
            'app.url' => 'https://api.freewings.example',
            'app.frontend_url' => 'https://freewings.example',
            'services.admin_email' => 'security@freewings.ma',
            'services.admin_password' => 'StrongAdminPassword123!',
            'database.default' => 'mysql',
            'database.connections.mysql.password' => 'StrongDatabasePassword123!',
            'queue.default' => 'redis',
            'cache.default' => 'redis',
            'logging.default' => 'stack',
            'logging.channels.single.level' => 'info',
            'observability.http.enabled' => true,
            'observability.http.sample_rate' => 0.1,
            'observability.sentry.dsn' => 'https://public@sentry.example.com/12345',
            'observability.sentry.allow_missing_in_production' => false,
            'observability.apm.transaction_sample_rate' => 0.05,
            'services.cmi.environment' => 'production',
            'services.cmi.client_id' => 'freewings-live-merchant',
            'services.cmi.store_key' => 'LiveCmiStoreKeyStrong123!',
            'cors.allowed_origins' => ['https://freewings.example'],
            'cors.allowed_origins_patterns' => [],
        ]);

        $this->artisan('app:production-check')
            ->expectsOutput('Production readiness check passed.')
            ->assertSuccessful();
    }

    public function test_production_check_fails_for_unsafe_production_config(): void
    {
        $this->configureProduction([
            'app.key' => '',
            'app.debug' => true,
            'app.url' => 'http://localhost',
            'app.frontend_url' => 'http://127.0.0.1:5173',
            'services.admin_email' => 'admin@example.com',
            'services.admin_password' => 'password',
            'database.default' => 'sqlite',
            'database.connections.mysql.password' => '',
            'queue.default' => 'sync',
            'cache.default' => 'file',
            'logging.default' => 'null',
            'logging.channels.single.level' => 'debug',
            'observability.http.enabled' => false,
            'observability.http.sample_rate' => 2,
            'observability.sentry.dsn' => null,
            'observability.sentry.allow_missing_in_production' => false,
            'observability.apm.transaction_sample_rate' => 2,
            'services.cmi.environment' => 'production',
            'services.cmi.certification_enabled' => true,
            'cors.allowed_origins' => ['*', 'http://localhost:5173'],
            'cors.allowed_origins_patterns' => ['/^https?:\/\/localhost$/'],
            'services.cmi.client_id' => '',
            'services.cmi.store_key' => 'short',
            'services.cmi.gateway_url' => 'http://payment.cmi.co.ma/fim/est3Dgate',
            'services.cmi.ok_url' => 'http://freewings.example/payment/cmi/success',
            'services.cmi.fail_url' => 'http://freewings.example/payment/cmi/failure',
            'services.cmi.callback_url' => 'http://api.freewings.example/api/payments/cmi/callback',
            'services.cmi.currency' => '840',
            'services.cmi.store_type' => 'PAYMENT',
            'services.cmi.transaction_type' => 'PAYMENT',
        ]);

        $this->artisan('app:production-check')
            ->expectsOutput('Production readiness check failed:')
            ->expectsOutput('- APP_KEY must be set to a generated base64 Laravel key.')
            ->expectsOutput('- APP_DEBUG must be false in production.')
            ->expectsOutput('- APP_URL must not point to localhost in production.')
            ->expectsOutput('- APP_URL must use HTTPS in production.')
            ->expectsOutput('- FRONTEND_URL must not point to localhost in production.')
            ->expectsOutput('- FRONTEND_URL must use HTTPS in production.')
            ->expectsOutput('- ADMIN_EMAIL must be a real non-placeholder address in production.')
            ->expectsOutput('- ADMIN_PASSWORD must be at least 16 characters and include upper, lower, number, and symbol characters.')
            ->expectsOutput('- DB_CONNECTION must not be sqlite in production.')
            ->expectsOutput('- QUEUE_CONNECTION must use an asynchronous production driver.')
            ->expectsOutput('- CACHE_DRIVER must use a shared production cache store.')
            ->expectsOutput('- LOG_CHANNEL must not be null in production.')
            ->expectsOutput('- LOG_LEVEL should be info, warning, error, or critical in production.')
            ->expectsOutput('- HTTP_TELEMETRY_ENABLED must be true in production.')
            ->expectsOutput('- HTTP_TELEMETRY_SAMPLE_RATE must be between 0 and 1.')
            ->expectsOutput('- SENTRY_LARAVEL_DSN must be configured in production, or SENTRY_ALLOW_MISSING_DSN_IN_PRODUCTION must be explicitly true as a temporary waiver.')
            ->expectsOutput('- APM_TRANSACTION_SAMPLE_RATE must be between 0 and 1.')
            ->expectsOutput('- CORS allowed origins must not include wildcards or localhost in production.')
            ->expectsOutput('- CMI_CLIENT_ID must be set for Morocco card payments.')
            ->expectsOutput('- CMI_STORE_KEY must be at least 16 characters.')
            ->expectsOutput('- CMI_GATEWAY_URL must use HTTPS in production.')
            ->expectsOutput('- CMI_OK_URL must use HTTPS in production.')
            ->expectsOutput('- CMI_FAIL_URL must use HTTPS in production.')
            ->expectsOutput('- CMI_CALLBACK_URL must use HTTPS in production.')
            ->expectsOutput('- CMI_CURRENCY must be 504 for Moroccan dirham payments.')
            ->expectsOutput('- CMI_STORE_TYPE must be 3D_PAY_HOSTING.')
            ->expectsOutput('- CMI_TRANSACTION_TYPE must be Auth, PreAuth, or Sale.')
            ->expectsOutput('- CMI_CERTIFICATION_ENABLED must be false in production.')
            ->assertFailed();
    }

    public function test_production_check_requires_admin_password_in_production(): void
    {
        $this->configureProduction([
            'app.key' => 'base64:'.str_repeat('A', 44),
            'app.debug' => false,
            'app.url' => 'https://api.freewings.example',
            'app.frontend_url' => 'https://freewings.example',
            'services.admin_email' => 'security@freewings.ma',
            'services.admin_password' => null,
            'database.default' => 'mysql',
            'database.connections.mysql.password' => 'StrongDatabasePassword123!',
            'queue.default' => 'redis',
            'cache.default' => 'redis',
            'logging.default' => 'stack',
            'logging.channels.single.level' => 'info',
            'observability.http.enabled' => true,
            'observability.http.sample_rate' => 0.1,
            'observability.sentry.dsn' => 'https://public@sentry.example.com/12345',
            'observability.sentry.allow_missing_in_production' => false,
            'observability.apm.transaction_sample_rate' => 0.05,
            'services.cmi.environment' => 'production',
            'services.cmi.client_id' => 'freewings-live-merchant',
            'services.cmi.store_key' => 'LiveCmiStoreKeyStrong123!',
            'cors.allowed_origins' => ['https://freewings.example'],
            'cors.allowed_origins_patterns' => [],
        ]);

        $this->artisan('app:production-check')
            ->expectsOutput('Production readiness check failed:')
            ->expectsOutput('- ADMIN_PASSWORD must be set before seeding a production admin.')
            ->assertFailed();
    }

    private function configureProduction(array $overrides): void
    {
        config(array_merge([
            'app.env' => 'production',
            'services.cmi.client_id' => 'freewings-cmi-client',
            'services.cmi.store_key' => 'StrongCmiStoreKey123!',
            'services.cmi.gateway_url' => 'https://payment.cmi.co.ma/fim/est3Dgate',
            'services.cmi.ok_url' => 'https://freewings.example/payment/cmi/success',
            'services.cmi.fail_url' => 'https://freewings.example/payment/cmi/failure',
            'services.cmi.callback_url' => 'https://api.freewings.example/api/payments/cmi/callback',
            'services.cmi.currency' => '504',
            'services.cmi.store_type' => '3D_PAY_HOSTING',
        ], $overrides));
    }
}
