# Clean verification

Run these commands in a disposable fresh checkout, never in the production application directory. Do not copy a deployed .env, database, uploaded files or live secrets. Tested with PHP 8.4.29, Composer 2.11.4, PHPUnit 11.5.58, Node 24.24.0 and npm 11.21.3. PHP requires the Composer-declared extensions, including SQLite PDO, PostgreSQL PDO, mbstring, XML, curl and zip. Use the committed dependency locks, not dependency updates.

Build the frontend first: the Laravel homepage serves the generated SPA, so a backend route test expects its index file.

## Frontend
```sh
cd frontend
npm ci --ignore-scripts --no-audit --no-fund
npm audit --audit-level=moderate
npm run typecheck
npm run lint
npm run test:contracts
npm run build
```

## Backend
```sh
cd ../backend
composer install --no-interaction --prefer-dist --no-scripts --no-plugins
composer audit --locked
test ! -e .env || { echo "Expected a fresh checkout without .env"; exit 1; }
php -r 'echo "APP_ENV=testing\nAPP_URL=http://localhost:8000\nAPP_KEY=base64:".base64_encode(random_bytes(32))."\nDB_CONNECTION=sqlite\nDB_DATABASE=:memory:\nCACHE_DRIVER=array\nSESSION_DRIVER=array\nQUEUE_CONNECTION=sync\nMAIL_MAILER=array\n";' > .env
php artisan package:discover
php vendor/bin/phpunit --colors=never
```

Run the test suite against isolated synthetic records only. Do not run production seeders: the public review source intentionally omits private platform seed data and its associated test. The available public snapshot suite has 165 tests.

Success means each command exits 0; installing packages or bundling alone is not sufficient. The contract tests exercise parser behavior for pagination, activity capacity and blog author/related article fields. They do not contact real services.


## Actual PostgreSQL verification

The CI workflow provisions a disposable PostgreSQL 17 service and runs the same full suite using `phpunit.pgsql.xml`. Locally, use an isolated, empty PostgreSQL 17 instance with database `freewings_test`, role `fw_ci`, SCRAM/password authentication, loopback-only bind, and a newly generated test-only password. Set the port and password as environment variables; never use an actual application password.

From the backend directory (after building frontend assets, installing dependencies and generating the local test application key):

```sh
# Example disposable Docker service, using a fresh password.
export DB_PASSWORD="$(openssl rand -hex 24)"
export DB_PORT=55432
docker run --rm -d --name freewings-verification-db \
  -e POSTGRES_DB=freewings_test -e POSTGRES_USER=fw_ci \
  -e POSTGRES_PASSWORD="$DB_PASSWORD" \
  -p 127.0.0.1:"$DB_PORT":5432 postgres:17
trap 'docker stop freewings-verification-db >/dev/null 2>&1 || true' EXIT
# Wait for pg_isready inside the disposable container.
for attempt in $(seq 1 30); do
  docker exec freewings-verification-db pg_isready -U fw_ci -d freewings_test && break
  sleep 1
done
php vendor/bin/phpunit --configuration phpunit.pgsql.xml --colors=never
docker stop freewings-verification-db
trap - EXIT
unset DB_PASSWORD DB_PORT
```

The PHPUnit configuration pins the loopback host, disposable database and role, and the application bootstrap rejects unexpected PostgreSQL targets. RefreshDatabase recreates schemas: never point the test runner at a deployed database. No production seeder or external provider is needed. Both database suites use their own disposable fixtures.

## Existing installations

This snapshot upgrades the dependency baseline to PHP 8.4, Laravel 12 and Sanctum 4; frontend tooling uses Vite 6 and React Router 7. Existing migrations were corrected for *fresh installations*: the original Sanctum token column now uses UUIDs to match the user primary key, and account-status backfill uses database-specific JSON extraction. Already-recorded migration files are not re-run by Laravel. Before deployment, independently inspect the live schema and runtime versions and write a separate reversible migration plan for any divergence. Never run `migrate:fresh` on production. Back up database and files, test upgrade and rollback in a private staging copy, rotate any historically exposed credentials, then seek explicit deployment approval.

The lockfile advisory results are point-in-time registry reports, not proof of zero vulnerabilities. Tests do not establish PostgreSQL 14 or other historical engine parity, independent concurrent request load limits, actual payment settlement, or complete penetration-test coverage.
