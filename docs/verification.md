# Clean verification

Run these commands in a disposable fresh checkout, never in the production application directory. Do not copy a deployed .env, database, uploaded files or live secrets. Tested with PHP 8.4.29, Composer 2.11.4, PHPUnit 10.5.45, Node 24.24.0 and npm 11.21.3. PHP requires the Composer-declared extensions, including SQLite PDO, mbstring, XML, curl and zip. Use the committed dependency locks, not dependency updates.

Build the frontend first: the Laravel homepage serves the generated SPA, so a backend route test expects its index file.

## Frontend
```sh
cd frontend
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm run lint
npm run test:contracts
npm run build
```

## Backend
```sh
cd ../backend
composer install --no-interaction --prefer-dist --no-scripts --no-plugins
test ! -e .env || { echo "Expected a fresh checkout without .env"; exit 1; }
php -r 'echo "APP_ENV=testing\nAPP_URL=http://localhost:8000\nAPP_KEY=base64:".base64_encode(random_bytes(32))."\nDB_CONNECTION=sqlite\nDB_DATABASE=:memory:\nCACHE_DRIVER=array\nSESSION_DRIVER=array\nQUEUE_CONNECTION=sync\nMAIL_MAILER=array\n";' > .env
php artisan package:discover
php vendor/bin/phpunit --colors=never
```

Run the test suite against isolated synthetic records only. Do not run production seeders: the public review source intentionally omits private platform seed data and its associated test. The available public snapshot suite has 164 tests.

Success means each command exits 0; installing packages or bundling alone is not sufficient. The contract tests exercise parser behavior for pagination, activity capacity and blog author/related article fields. They do not contact real services.
