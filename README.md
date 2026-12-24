# FreeWings — Travel discovery platform

> **Source snapshot (24 December 2026):** This separate review branch contains the newer booking, CMI certification, localization, search, telemetry, API and test source recovered from the VPS. The source was compared to the supplied development archive (386 overlapping core files match byte for byte). Production configuration, runtime data, fixed demo-account credentials, the seeder test that contains those credentials, and unreviewed seed datasets are excluded. Dependency lockfiles and current build configuration are included. The available public snapshot suite and clean locked-dependency builds passed in an isolated environment after applying the verification fixes below; production parity is not established. The earlier main branch and live deployment are unchanged.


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
| Web application | React 18, TypeScript, Vite, Tailwind CSS |
| API | PHP 8.1+, Laravel 10, REST endpoints |
| Authentication | Laravel Sanctum |
| Persistence | PostgreSQL |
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
composer install
cp .env.example .env
# Configure a new local PostgreSQL database in .env.
php artisan key:generate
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

Fresh local execution on 24 December 2026 (PHP 8.4.29, Composer 2.11.4, Node 24.24.0, npm 11.21.3):

| Check | Result |
| --- | --- |
| Locked Composer and npm installs | Passed |
| PHPUnit, isolated SQLite and synthetic data | 164 tests, 1,154 assertions |
| TypeScript app and Node configurations | Passed |
| ESLint | Passed |
| Frontend API-parser regression tests | 3 passed |
| Production frontend asset build | Passed |

The public test suite excludes the private platform-data seeder test and data. The verification workflow runs these gates independently of production on changes to the review branch. GitHub Actions status is the source of truth for hosted CI results. Tests are not a live payment or production-scale certification.

## Further reading

- [Project documentation](PROJECT_DOCUMENTATION.md) — architecture and design intent.
- [Repository structure analysis](USEFULNESS_ANALYSIS.md) — historical organization notes.
- [Developer portfolio](https://anass.elevya.tech/) — additional projects.

## Rights

The existing project documentation identifies the project as proprietary, with all rights reserved. Public visibility does not grant a separate reuse license; third-party dependencies retain their respective licenses.
