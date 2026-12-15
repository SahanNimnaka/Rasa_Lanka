# RasaLanka API

**Status:** Laravel 13 customer-authentication foundation is present locally; M1 is uncommitted and awaiting review. Recipe-domain and admin APIs are not implemented.

This directory contains the RasaLanka REST API scaffold. The existing README was retained and updated in place; Laravel's generic scaffold README was not copied.

## Selected stack

- PHP 8.5.13
- Laravel Framework 13.45.0
- Laravel Sanctum 4.5.0
- PostgreSQL 18.7 on `127.0.0.1:5433` (local target)
- API prefix: `/api/v1`

The separate PostgreSQL 19 installation remains on port `5432`.

## Current setup state

- `composer.json` and `composer.lock` define the Laravel 13 application and Sanctum dependency.
- `.env.example` contains local connection placeholders for database `rasalanka`, runtime role `rasalanka_app`, and migration role `rasalanka_migrator`.
- The runtime connection is `pgsql` and uses `DB_USERNAME` / `DB_PASSWORD`.
- The migration connection is `pgsql_migrator` and uses `DB_MIGRATION_USERNAME` / `DB_MIGRATION_PASSWORD`.
- PostgreSQL runtime and migrator roles are separate. Framework/Sanctum migrations and the customer-role migration have been applied locally through the migrator role.
- Customer registration, login, logout, and current-user routes use stateful Sanctum cookie sessions; bearer-token authentication is not supported.
- `docs/api/openapi.yaml` documents the implemented auth paths plus catalog paths explicitly marked contract-only.
- No recipe/catalog/pantry domain route, table, seed, or import exists.
- Customer email verification is not required: newly registered customers can sign in immediately, including accounts whose `email_verified_at` is null. The column remains available for existing data and API compatibility. Password reset remains supported.

For local development, create `.env` from `.env.example` and set the local application and migration credentials privately. Keep `rasalanka_app` for normal Laravel runtime operations and use `rasalanka_migrator` only for migrations:

```sh
php artisan migrate --database=pgsql_migrator
```

Do not use the runtime role for migrations or put migration credentials in source control. `DB_MIGRATION_PASSWORD` must remain in the ignored local `.env` file. No production service or infrastructure has been provisioned.
