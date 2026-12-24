<?php

namespace Tests;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Application;

trait CreatesApplication
{
    /**
     * Creates the application.
     */
    public function createApplication(): Application
    {
        $app = require __DIR__.'/../bootstrap/app.php';

        $app->make(Kernel::class)->bootstrap();

        // RefreshDatabase may recreate schema: refuse unexpected database targets.
        $connection = $app['config']->get('database.default');
        $db = $app['config']->get('database.connections.'.$connection, []);
        $integration = (string) env('FW_PGSQL_INTEGRATION', '') === '1';
        $sqliteSafe = ! $integration && $connection === 'sqlite'
            && ($db['database'] ?? null) === ':memory:' && empty($db['url']);
        $pgsqlSafe = $integration && $connection === 'pgsql'
            && ($db['host'] ?? null) === '127.0.0.1'
            && ($db['database'] ?? null) === 'freewings_test'
            && ($db['username'] ?? null) === 'fw_ci'
            && empty($db['url']) && ! empty($db['password']);
        if (! $app->environment('testing') || (! $sqliteSafe && ! $pgsqlSafe)) {
            throw new \RuntimeException('Tests require a disposable SQLite or loopback PostgreSQL database.');
        }

        return $app;
    }
}
