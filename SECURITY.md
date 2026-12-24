# Security and verification

## Scope

This source is a public development snapshot with synthetic fixtures. Do not commit or submit real environment configuration, payment signing keys, mail credentials, database exports, private datasets, or customer information. Example configuration contains placeholders; generate new local values. Provider signing keys and administrative passwords belong in the environment rather than the repository.

## Regression assurance

The [verification workflow](.github/workflows/verify.yml) tests a clean locked build, Composer and npm advisory checks, SQLite and an isolated real PostgreSQL 17 service, TypeScript, lint, and frontend parser/router runtime contracts. Jobs use read-only repository permission and never deploy or connect to a live payment gateway. Relevant regression coverage includes authentication and role/ownership boundaries, account suspension, CORS/security headers, booking capacity, signed callbacks and payment replay handling, catalog visibility and safe reconciliation CSV handling.

On 24 December 2026, a scoped dependency remediation and upgrade to the verified PHP 8.4/Laravel 12/Vite 6/React Router 7 baseline reduced the original Composer audit from **137 advisory records across 21 packages** to zero detected advisories, and npm audit from **35 vulnerable dependency entries** to zero detected entries. Those counts use different registry metrics and must not be combined. Results can change as new advisories are published. Only verified lockfiles are used in CI; updates must pass the same gates.

## Limits and deployment safety

A green workflow does not demonstrate production security, third-party payment certification, complete code coverage, pen-test assurance or concurrency under production load. Public fixtures omit private seed datasets. Existing database migrations, live credentials and runtime versions need separate validation and an approved deployment/rollback procedure; see [Verification guide](docs/verification.md#existing-installations). Do not run the test configuration against production.

## Reporting

Please avoid placing credentials, payment data or exploit details in public issues. Use an existing private communication channel or the contact option on the [developer portfolio](https://anass.elevya.tech/), with the affected version, reproduction context and impact, without actual customer records or keys.
