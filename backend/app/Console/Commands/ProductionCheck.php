<?php

namespace App\Console\Commands;

use App\Services\CmiPaymentService;
use App\Services\SentryReporter;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class ProductionCheck extends Command
{
    protected $signature = 'app:production-check {--force : Run checks even when APP_ENV is not production}';

    protected $description = 'Validate security-sensitive production configuration before deployment.';

    public function handle(): int
    {
        if (config('app.env') !== 'production' && ! $this->option('force')) {
            $this->info('Production check skipped because APP_ENV is not production.');

            return self::SUCCESS;
        }

        $failures = collect();

        if (! $this->hasValidAppKey()) {
            $failures->push('APP_KEY must be set to a generated base64 Laravel key.');
        }

        if (config('app.debug')) {
            $failures->push('APP_DEBUG must be false in production.');
        }

        if ($this->isLocalUrl((string) config('app.url'))) {
            $failures->push('APP_URL must not point to localhost in production.');
        }

        if (! $this->isHttpsUrl((string) config('app.url'))) {
            $failures->push('APP_URL must use HTTPS in production.');
        }

        if ($this->isLocalUrl((string) config('app.frontend_url'))) {
            $failures->push('FRONTEND_URL must not point to localhost in production.');
        }

        if (! $this->isHttpsUrl((string) config('app.frontend_url'))) {
            $failures->push('FRONTEND_URL must use HTTPS in production.');
        }

        if (! config('services.admin_password')) {
            $failures->push('ADMIN_PASSWORD must be set before seeding a production admin.');
        }

        if ($this->hasPlaceholderAdminEmail()) {
            $failures->push('ADMIN_EMAIL must be a real non-placeholder address in production.');
        }

        if (config('services.admin_password') && ! $this->hasStrongAdminPassword()) {
            $failures->push('ADMIN_PASSWORD must be at least 16 characters and include upper, lower, number, and symbol characters.');
        }

        if (config('database.default') === 'sqlite') {
            $failures->push('DB_CONNECTION must not be sqlite in production.');
        }

        if ($this->databasePasswordRequiredButMissing()) {
            $connection = config('database.default');
            $failures->push("DB_PASSWORD must be set for the {$connection} production connection.");
        }

        if (in_array(config('queue.default'), ['sync', 'null'], true)) {
            $failures->push('QUEUE_CONNECTION must use an asynchronous production driver.');
        }

        if (in_array(config('cache.default'), ['array', 'file', 'null'], true)) {
            $failures->push('CACHE_DRIVER must use a shared production cache store.');
        }

        if (config('logging.default') === 'null') {
            $failures->push('LOG_CHANNEL must not be null in production.');
        }

        if ($this->productionLogLevelIsDebug()) {
            $failures->push('LOG_LEVEL should be info, warning, error, or critical in production.');
        }

        if (! (bool) config('observability.http.enabled')) {
            $failures->push('HTTP_TELEMETRY_ENABLED must be true in production.');
        }

        if ((float) config('observability.http.sample_rate') < 0 || (float) config('observability.http.sample_rate') > 1) {
            $failures->push('HTTP_TELEMETRY_SAMPLE_RATE must be between 0 and 1.');
        }

        if (! app(SentryReporter::class)->configured() && ! (bool) config('observability.sentry.allow_missing_in_production')) {
            $failures->push('SENTRY_LARAVEL_DSN must be configured in production, or SENTRY_ALLOW_MISSING_DSN_IN_PRODUCTION must be explicitly true as a temporary waiver.');
        }

        if ((float) config('observability.apm.transaction_sample_rate') < 0 || (float) config('observability.apm.transaction_sample_rate') > 1) {
            $failures->push('APM_TRANSACTION_SAMPLE_RATE must be between 0 and 1.');
        }

        if ($this->corsAllowsUnsafeOrigins()) {
            $failures->push('CORS allowed origins must not include wildcards or localhost in production.');
        }

        $this->cmiProductionFailures()
            ->each(fn (string $failure) => $failures->push($failure));

        if ($failures->isNotEmpty()) {
            $this->error('Production readiness check failed:');
            $failures->each(fn (string $failure) => $this->line("- {$failure}"));

            return self::FAILURE;
        }

        $this->info('Production readiness check passed.');

        return self::SUCCESS;
    }

    private function hasValidAppKey(): bool
    {
        $key = (string) config('app.key');

        return Str::startsWith($key, 'base64:') && strlen($key) >= 39;
    }

    private function isLocalUrl(string $url): bool
    {
        return Str::contains($url, ['localhost', '127.0.0.1', '0.0.0.0']);
    }

    private function isHttpsUrl(string $url): bool
    {
        return Str::startsWith($url, 'https://');
    }

    private function databasePasswordRequiredButMissing(): bool
    {
        $connection = config('database.default');

        if (in_array($connection, ['sqlite', 'testing'], true)) {
            return false;
        }

        return blank(config("database.connections.{$connection}.password"));
    }

    private function hasPlaceholderAdminEmail(): bool
    {
        $email = strtolower(trim((string) config('services.admin_email')));

        return blank($email)
            || $email === 'admin@example.com'
            || Str::endsWith($email, ['@example.com', '@example.test', '@test.com', '@localhost']);
    }

    private function hasStrongAdminPassword(): bool
    {
        $password = (string) config('services.admin_password');

        return strlen($password) >= 16
            && preg_match('/[a-z]/', $password)
            && preg_match('/[A-Z]/', $password)
            && preg_match('/\d/', $password)
            && preg_match('/[^A-Za-z0-9]/', $password);
    }

    private function corsAllowsUnsafeOrigins(): bool
    {
        $origins = collect(config('cors.allowed_origins', []));
        $patterns = collect(config('cors.allowed_origins_patterns', []));

        return $origins
            ->merge($patterns)
            ->contains(function ($origin) {
                $origin = (string) $origin;

                return $origin === '*'
                    || $this->isLocalUrl($origin)
                    || Str::contains($origin, ['localhost', '127\.0\.0\.1', '0\.0\.0\.0']);
            });
    }

    private function productionLogLevelIsDebug(): bool
    {
        $channel = (string) config('logging.default');
        $level = strtolower((string) config("logging.channels.{$channel}.level", config('logging.channels.single.level', 'debug')));

        return $level === 'debug';
    }

    private function cmiProductionFailures()
    {
        return collect(app(CmiPaymentService::class)->configurationReport()['checks'])
            ->where('severity', 'blocking')
            ->pluck('message');
    }
}
