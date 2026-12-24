# FreeWings — Travel discovery platform

> **Verified public development snapshot (24 December 2026):** The reviewed source includes booking and CMI certification workflows, localization, search, telemetry, API contracts and synthetic tests. The public tree excludes deployed configuration, private seed datasets, live credentials and the credential-bearing seeder test. It is deliberately separate from the live deployment; do not infer production parity.

A full-stack travel and tourism project focused on discovering destinations and experiences in Morocco. FreeWings combines a traveler-facing React application with a Laravel API and PostgreSQL data model.

**Project links:** [FreeWings demo](https://freewings.elevya.tech/) · [Developer portfolio](https://anass.elevya.tech/) · [Technical documentation](PROJECT_DOCUMENTATION.md)

## What the project demonstrates

- A structured catalog for destinations, tours, hotels, restaurants, activities and articles.
- Unified search across travel-related content.
- User registration, authentication, profiles and reviews.
- Administrative content management and moderation.
- Professional-facing tour management, verification and schedule operations.

These capabilities are represented in the source tree, including the API routes. The public repository is a development snapshot; deployment parity, live payment settlement and production readiness are not established by offline tests.

## Architecture

| Layer | Technology |
| --- | --- |
| Web application | React 18, TypeScript, Vite 6, React Router 7, Tailwind CSS |
| API | PHP 8.4, Laravel 12, REST endpoints |
| Authentication | Laravel Sanctum 4 |
| Persistence | PostgreSQL (17 verified); SQLite for fast tests |
| Development checks | PHPUnit, ESLint, Laravel Pint |

```text
frontend/    React application and API integration
backend/     Laravel API, controllers, data models and migrations
database/    Database schema and data resources
documentation/  Project design and requirements
```

For an overview of the API boundaries, see [backend/routes/api.php](backend/routes/api.php). The separate API and frontend make it possible to evolve the user experience without duplicating business logic.

## Local development

Use an isolated development database and configuration. Review the dependency manifests and environment settings before starting; never connect this checkout to production or import unreviewed data.

Backend (PHP, Composer and PostgreSQL):

```bash
cd backend
composer install --no-interaction --prefer-dist --no-plugins --no-scripts
cp .env.example .env
# Configure a new local PostgreSQL database in .env.
php artisan key:generate
php artisan package:discover
php artisan migrate
php artisan serve
```

Frontend (Node.js and npm), in a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Review the frontend API configuration before connecting it to the local backend. Use synthetic data for demonstrations and tests.

## Verification

[Clean verification guide](docs/verification.md) · [Automated checks](https://github.com/Anassb3m/FreeWings/actions/workflows/verify.yml)

Fresh local execution on 24 December 2026 (PHP 8.4.29, Laravel 12.78.0, Composer 2.11.4, PHPUnit 11.5.58, Node 24.24.0, npm 11.21.3):

| Check | Observed result |
| --- | --- |
| Locked Composer and npm installs | Passed |
| PHPUnit, isolated SQLite and synthetic data | 165 tests, 1,161 assertions |
| PHPUnit, disposable real PostgreSQL 17.12 | 165 tests, 1,161 assertions |
| TypeScript app and Node configurations / ESLint | Passed |
| Frontend parser and router runtime contracts | 5 passed |
| Production frontend asset build | Passed |
| Dependency advisories (Composer / npm) | 0 detected / 0 detected |

Testing on PostgreSQL exposed and corrected UUID token schema, JSON backfill, recommendation scoring, slug lookup, decimal serialization and booking-capacity query defects that a SQLite-only suite missed. The suite covers admin / ownership boundaries, callback signature and amount verification, payment replay controls, catalog visibility, capacity, CSV export handling, and security headers. CSV reconciliation exports neutralize formula-like cells to avoid spreadsheet interpretation.

The GitHub Actions workflow runs both database suites, advisory checks, both frontend type checks, lint, parser/router contracts and asset builds without live secrets. GitHub Actions is the source of truth for hosted results. Tests are not a load test or live payment certification. Router tests are in-memory library runtime tests, not browser-rendered end-to-end authentication.

See [Security and limitations](SECURITY.md) and [Verification guide](docs/verification.md). The new PHP/framework requirements and historical migration corrections apply to the reviewed source; an existing production database requires a separate, backed-up migration and deployment plan.

## Further reading

- [Project documentation](PROJECT_DOCUMENTATION.md) — architecture and design intent.
- [Repository structure analysis](USEFULNESS_ANALYSIS.md) — historical organization notes.
- [Developer portfolio](https://anass.elevya.tech/) — additional projects.

## Rights

The existing project documentation identifies the project as proprietary, with all rights reserved. Public visibility does not grant a separate reuse license; third-party dependencies retain their respective licenses.
