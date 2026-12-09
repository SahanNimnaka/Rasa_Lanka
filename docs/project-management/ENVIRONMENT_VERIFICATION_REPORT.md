# Development Environment Verification Report

**As of:** 2026-12-08
**Scope:** Read-only version, dependency and local-service checks. No installation, configuration, migration, database write, build or test was performed.

## Verified runtimes and dependencies

| Component | Observed | Result |
|---|---|---|
| Node.js / npm | 24.23.0 / 11.21.3 | Installed. Node 24 satisfies Vite 8's engine range. |
| Customer dependency tree | Lockfile and installed `node_modules`; `npm ls --depth=0` resolves packages | Present. No build/tests run. Installed versions include React 19.3.1, React Router DOM 7.18.6, Vite 8.3.8, Tailwind 4.3.5 and TypeScript 6.0.3. |
| PHP / Composer | 8.5.13 / 2.11.3 | Installed. |
| Laravel / Sanctum | 13.45.0 / 4.5.0 | Installed in `api/vendor`; `php artisan --version` confirms Laravel. |
| Composer platform check | `composer check-platform-reqs --no-dev` | Passed. PHP `PDO`, `pdo_pgsql` and `pgsql` extensions are loaded. |
| API frontend tooling | `api/package.json` lists Vite 7; no `api/package-lock.json` or `api/node_modules` | Not installed/locked in this worktree. No install attempted. |
| Admin frontend | README only; no manifest/source | Not available to version-check. |
| Docker / PATH clients | Docker, `psql`, `pg_isready` not on `PATH` | PostgreSQL binaries were invoked from their versioned installation folders. |

## PostgreSQL 18 versus 19

- Windows `sc.exe qc` and `sc.exe queryex` report `postgresql-x64-18` and `postgresql-x64-19` as Running. Their configured service commands point to `C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe` with data directory `...\18\data` and `C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe` with data directory `...\19\data`, respectively.
- Running each installation's corresponding `bin\postgres.exe --version` reports `postgres (PostgreSQL) 18.7` and `postgres (PostgreSQL) 19.0`. This establishes the installed server binaries associated with the configured Windows services and is sufficient to identify the local service installation versions without database credentials.
- The Windows CIM service/process query was denied by local permissions, so the active service child process could not be independently inspected. Port readiness checks still accept connections on 5433 and 5432.
- `pg_isready` accepts connections at `127.0.0.1:5433` and `127.0.0.1:5432`.
- `api/.env.example` selects `DB_HOST=127.0.0.1`, `DB_PORT=5433`, database `rasalanka`, and user `rasalanka_app`. `api/README.md` identifies 18.7 on 5433 and 19 on 5432.
- A read-only `SHOW server_version` query failed because both endpoints require a password. No `api/.env` or database password exists in the project, and none was requested. Therefore the local service/install version is established from service configuration and binary metadata, while SQL-reported `server_version` for a credentialed application connection remains unverified. No service or PostgreSQL configuration was changed.
- API documentation states the RasaLanka database and role have not been provisioned and application migrations have not run. Only framework/Sanctum baseline migrations are present.

## Local browser auth configuration mismatch

`apps/customer/.env.example` and the customer API fallback now use `http://localhost:8000`. The API example/default uses `http://localhost:8000` and `localhost:5173` for APP_URL, CORS and Sanctum stateful domains. The owner selected `localhost` consistently for local browser/API development. The local `.env` files are ignored and were not copied or documented.

## Compatibility references

- [Laravel 13 supported PHP versions](https://laravel.com/php/docs/13.x/releases)
- [Vite 8 Node.js requirements](https://vite.dev/blog/announcing-vite8)
- [PostgreSQL supported-version policy](https://www.postgresql.org/support/versioning/)

## Outcome

The installed Node/PHP/Laravel baseline is broadly compatible. PostgreSQL 18.7 is the version of the installation configured for the API example's port 5433, based on Windows service path/data-directory evidence plus that installation's server binary version; PostgreSQL 19.0 is separately configured for port 5432. Credentialed SQL confirmation of the selected connection and RasaLanka DB/role provisioning remain integration gates, not unknown installation versions. API domain routes, admin dependencies and consistent auth origins also remain outstanding. No test suite or build was run.
