# FreeWings — Travel discovery platform

> **Source snapshot (24 December 2026):** This separate review branch contains the newer booking, CMI certification, localization, search, telemetry, API and test source recovered from the VPS. The source was compared to the supplied development archive (386 overlapping core files match byte for byte). Production configuration, runtime data, fixed demo-account credentials, the seeder test that contains those credentials, and unreviewed seed datasets are excluded. Dependency lockfiles and current build configuration are included. The full suite and a clean build have not been rerun; this is a code-review snapshot, not a verified reproducible release. The earlier main branch and live deployment are unchanged.


A full-stack travel and tourism project focused on discovering destinations and experiences in Morocco. FreeWings combines a traveler-facing React application with a Laravel API and PostgreSQL data model.

**Project links:** [FreeWings demo](https://freewings.elevya.tech/) · [Developer portfolio](https://anass.elevya.tech/) · [Technical documentation](PROJECT_DOCUMENTATION.md)

## What the project demonstrates

- A structured catalog for destinations, tours, hotels, restaurants, activities and articles.
- Unified search across travel-related content.
- User registration, authentication, profiles and reviews.
- Administrative content management and moderation.
- Professional-facing tour management, verification and schedule operations.

These capabilities are represented in the source tree, including the API routes. The public repository is a development snapshot; deployment parity, end-to-end test results and production readiness should be verified separately.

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
npm install
npm run dev
```

Review the frontend API configuration before connecting it to the local backend. Use synthetic data for demonstrations and tests.

## Verification

```bash
# Backend, with an isolated test database
cd backend
php artisan test

# Frontend, in its own directory
cd frontend
npm run lint
npm run build
```

These commands are provided for verification, not as claims that all tests currently pass. Review infrastructure, permissions and dependency versions before production deployment.

## Further reading

- [Project documentation](PROJECT_DOCUMENTATION.md) — architecture and design intent.
- [Repository structure analysis](USEFULNESS_ANALYSIS.md) — historical organization notes.
- [Developer portfolio](https://anass.elevya.tech/) — additional projects.

## Rights

The existing project documentation identifies the project as proprietary, with all rights reserved. Public visibility does not grant a separate reuse license; third-party dependencies retain their respective licenses.
