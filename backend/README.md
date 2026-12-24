# FreeWings API

Laravel REST backend for the FreeWings marketplace: authentication and role authorization, normalized catalog contracts, localization, booking lifecycles, CMI payment reconciliation, administration, telemetry and search.

The reviewed dependency baseline uses PHP 8.4, Laravel 12, Sanctum 4 and PostgreSQL. Use the main [README](../README.md) for architecture and the [clean verification guide](../docs/verification.md) for isolated locked installs, SQLite and PostgreSQL test suites. Build the frontend first, because the web homepage serves its compiled SPA.

Only synthetic data is used for verification. Do not copy deployment environments, live keys or private datasets into this checkout. The [security notes](../SECURITY.md) distinguish verified build and test evidence from production readiness.
