# RasaLanka 2.0 — Milestone M1 Completion Report

**Status:** **Step 1 authentication implementation and local acceptance checks pass.** M1 was subsequently committed, pushed, and CI-verified. This report remains scoped to M1; Step 2 database implementation was authorized separately.
**Date:** 2026-12-09
**Starting commit:** `1c27c271cb57823b2663c94998aa4e83007af3a5` (`main`)
**Authorization:** Owner authorized M1 exactly as scoped, including changing `SahanNimnaka/Rasa_Lanka` to private.

> **Reverification update (2026-12-09):** Local Composer validation, Pint, Laravel tests, customer lint/tests/build, OpenAPI parsing/reference checks, and route comparison pass. A disposable-SQLite live HTTP smoke test also exercised real Laravel cookie-session and CSRF behavior. The four supplied M1 findings are mapped and verified below. P3-06 customer idle/absolute expiry is also configured/enforced locally. This does not implement email verification, password reset, admin session policy, or production configuration.

> **Delivery correction (2026-12-09):** The owner later authorized M1 delivery. Commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2` was pushed to `origin/main`; GitHub Actions run #48277922067 passed for the API and customer frontend. The owner then separately authorized Step 2 database implementation. See [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md); this is not Step 3 authorization.

## 1. Scope delivered

M1 is a foundation and contract slice:

- Repository made private; CI verified active.
- API response envelope, pagination convention and OpenAPI foundation.
- Stateful Sanctum cookie/session customer authentication.
- Existing framework/Sanctum foundation migrations applied locally through the migrator role.
- Customer frontend connected to the real auth API (no mock dependency for auth).
- Customer authentication applies the approved 30-minute idle default and 8-hour absolute-session limit on current-user routes.

M1 explicitly did **not** implement recipe-domain functionality, recipe import/catalog
population, quantity/serving work, admin frontend/roles, AI provider integration,
production configuration, or any change to owner-approved decisions.

## 2. Repository, GitHub and CI

| Item | Result |
|---|---|
| Visibility | `SahanNimnaka/Rasa_Lanka` is **private** (`private=true`, `visibility=private`), default branch `main`, head still `1c27c271…`. |
| Branch protection | The `protect-main` ruleset (id `29084104`) was active while the repository was public. GitHub Free disables repository rulesets on private repositories: the ruleset API now returns **403** (“Upgrade to GitHub Pro or make this repository public to enable this feature.”) and `main` reports `protected=false`. Accepted by the owner (“Keep private, continue M1”); documented in the decision register and Phase 3 report. |
| CI workflow | `.github/workflows/ci.yml` is unchanged by M1 and remains `state=active`. It runs Composer validation, the Laravel suite on SQLite, and customer lint/test/build on Node 24. |
| CI evidence | First run `#48251458673` completed **success** on the committed baseline `1c27c27`. Because M1 is not pushed, CI has not yet run on the M1 working tree; the identical local commands were executed instead (section 8). |
| Force-push/history | No force-push, reset, rebase or history rewrite occurred. |

## 3. API endpoints and behavior

Base path `/api/v1`. All responses follow `{ success, data, meta.api_version }` or the
error envelope (section 5). Authentication is first-party Sanctum session cookies only:
protected customer endpoints reject bearer tokens with `401`, and no `localStorage` auth
is used. Register/login require a request that passed the Sanctum stateful frontend
middleware (matching `Origin`/`Referer`); otherwise they return a controlled `400`
`bad_request` envelope instead of a server error.

| Endpoint | Access | Behavior |
|---|---|---|
| `GET /sanctum/csrf-cookie` | Public | Issues the `XSRF-TOKEN` cookie used by stateful requests. |
| `POST /api/v1/auth/register` (alias `/api/v1/register`) | Public, `throttle:10,1` | Server-side validation, trimmed/lowercased email, password hashing, role forced to `customer` (client role input ignored), logs in and regenerates the session, returns `201` with the safe user resource. |
| `POST /api/v1/auth/login` (alias `/api/v1/login`) | Public, `throttle:6,1` | Validates credentials via the `web` guard, regenerates the session, returns the safe user resource; bad credentials return `401`. |
| `POST /api/v1/auth/logout` (alias `/api/v1/logout`) | Authenticated | Logs out, invalidates the session and regenerates the CSRF token; returns `data: null`. |
| `GET /api/v1/auth/me` (aliases `/api/v1/me`, `/api/v1/user`) | Authenticated | Returns the caller’s safe profile including role; rejects sessions missing authentication time or at/after the approved 8-hour absolute lifetime. |

Additional guarantees:

- Role is assigned server-side as `customer`; no privileged role can be self-assigned.
- Passwords are stored via the existing `hashed` model cast and Laravel `Password` rules
  (minimum 8 characters, letters and numbers, confirmed).
- Login and registration regenerate the session ID; regression tests assert the
  pre-authentication session ID changes.
- Logout invalidates the session and rotates the CSRF token; a feature test asserts
  the token changes.
- Validation errors, unauthenticated requests, CSRF mismatches, throttling, 404 and
  server errors are mapped to stable error codes.
- CORS allows only configured origins (`CORS_ALLOWED_ORIGINS`, default
  `http://localhost:5173`) with credentials and exposes `X-Request-ID`; Sanctum
  stateful domains default to `localhost:5173`. The `rasalanka-api-session` session
  cookie is HttpOnly and SameSite=Lax locally, `Secure` configurable for HTTPS; the
  separate `XSRF-TOKEN` cookie is intentionally JavaScript-readable so the SPA can
  copy it into `X-XSRF-TOKEN`.
- A feature test checks the issued session cookie is HttpOnly and SameSite=Lax and
  that local HTTP does not set Secure. HTTPS deployments must set
  `SESSION_SECURE_COOKIE=true`; production domain/SameSite behavior remains unverified.

### Supplied independent review findings

| Finding | Current correction | Regression/evidence |
|---|---|---|
| M1 — Frontend logout failure handling | `AuthProvider` clears local auth only after `authService.logout()` resolves. Logout treats `401` as an already-ended session, retries once after `419`, and propagates other failures. | Frontend integration/API-service tests confirm non-401 failures preserve the session and `401` clears auth. |
| M2 — Authentication requests without Origin/Referer | Register/login routes require `RequireStatefulSession`, which requires the Sanctum stateful marker and a session. Requests lacking trusted Origin/Referer context are rejected with `400 bad_request`. | API feature tests verify register and login without Origin/Referer are rejected and do not authenticate/create a user. |
| M3 — Unexpected bearer-token authentication | `HasApiTokens` was removed from the customer `User` model; protected customer endpoints are session-only. | Bearer-token feature tests verify current-user aliases and logout reject a stored personal-access token with `401`, not a server error. |
| M4 — OpenAPI contract mismatches | OpenAPI documents the implemented auth aliases, stateful-session `400`, CSRF `419`, validation/throttle/auth responses and the actual success/error/user schemas; catalog operations are explicitly contract-only. | YAML parse, internal-reference resolution, operation checks and live route comparison passed (details below). |

## 4. OpenAPI foundation

**Location:** [`docs/api/openapi.yaml`](../api/openapi.yaml) (OpenAPI **3.1.0**).

- Documents the implemented auth surface and the canonical/alias paths.
- Documents catalog read surfaces (`/categories`, `/recipes`, `/recipes/{recipe}`) as
  **contract only** with `x-contract-status: contract-only`.
- Recipe ingredient quantity fields are intentionally left unfinalized pending Phase 2
  review and P2-15; the contract preserves source wording instead of freezing numerics.
- Documents the configured session cookie name (`rasalanka-api-session`), the
  JavaScript-readable `XSRF-TOKEN` cookie, `400` stateful-session failures and `419`
  CSRF failures for register/login, and `additionalProperties: true` because Laravel
  ignores unknown/role fields rather than rejecting them.
- OpenAPI YAML 3.1.0 was parsed with the cached `yaml` package in a temporary directory;
  no project manifest or lockfile changed. All 73 internal references resolved, all
  13 operations have unique operation IDs and responses, and the 9 implemented
  versioned API routes match. The CSRF route is separate; 3 catalog operations are
  contract-only. Request/response fields and status codes were also compared manually
  with the form requests, response resource/envelope and Laravel exception mapping.
  A full OpenAPI meta-schema validator was not run.

[`docs/api/API_DESIGN.md`](../api/API_DESIGN.md) now records the finalized success,
error, pagination and auth conventions plus implementation status.

## 5. Response envelope

Success (item): `{ "success": true, "data": …, "meta": { "api_version": "v1" } }`

Collections add top-level `links`; paginated collections add `meta.pagination`
(`current_page`, `per_page`, `total`, `last_page`, `from`, `to`).

Error: `{ "success": false, "error": { "code", "message", "details"? }, "meta": { "api_version": "v1" }, "request_id": <uuid> }`
with the same request ID in the `X-Request-ID` header. Server errors never expose
exception details. Stable codes include `unauthenticated`, `forbidden`, `not_found`,
`method_not_allowed`, `csrf_token_mismatch`, `validation_failed`, `too_many_requests`
and `internal_server_error`.

## 6. Database migrations and tables

Applied locally via `php artisan migrate --database=pgsql_migrator --force` against
PostgreSQL 18.7 (`127.0.0.1:5433/rasalanka`) as `rasalanka_migrator`:

| Migration | Table(s) |
|---|---|
| `0001_01_01_000000_create_users_table` | `users`, plus `password_reset_tokens` and `sessions` |
| `0001_01_01_000001_create_cache_table` | `cache`, `cache_locks` |
| `0001_01_01_000002_create_jobs_table` | `jobs`, `job_batches`, `failed_jobs` |
| `2026_12_07_231626_create_personal_access_tokens_table` | `personal_access_tokens` |
| `2026_12_09_000000_add_role_to_users_table` (new) | adds `users.role` (default `customer`) |

Total: **10 tables** (`migrations` plus the nine above). No recipe, catalog, category,
ingredient, pantry or other domain table exists; no seed or import was run.

The baseline `users` migration was reverted to its original form and the role addition
was isolated in the new migration, so the change is reviewable and reversible. Runtime
write access was verified as `rasalanka_app` (insert/update/sequence use) inside a
transaction and rolled back — `users` returned to 0 rows. `rasalanka_app` remains
NOSUPERUSER, NOCREATEDB, NOCREATEROLE with no `CREATE` on schema `public`.

The runtime role now has only `SELECT` on `migrations`; `INSERT`, `UPDATE` and `DELETE`
were revoked so migration history is migrator-only. `php artisan migrate:status
--database=pgsql` still works with the runtime role, and no migration or test depends
on runtime writes to that table.

## 7. Files created and modified (uncommitted)

### Created

| File | Purpose |
|---|---|
| `api/app/Http/Controllers/Api/V1/AuthController.php` | Register/login/logout/me; rotates session on login/registration and records authentication time. |
| `api/app/Http/Middleware/RequireStatefulSession.php` | Rejects session-writing auth calls without a Sanctum stateful session. |
| `api/app/Http/Middleware/EnforceAbsoluteSessionLifetime.php` | Enforces the approved 8-hour customer absolute session limit on current-user routes. |
| `api/app/Http/Requests/Auth/RegisterRequest.php` | Registration validation and normalization. |
| `api/app/Http/Requests/Auth/LoginRequest.php` | Login validation and normalization. |
| `api/app/Http/Resources/UserResource.php` | Safe user payload including role. |
| `api/app/Http/Responses/ApiResponse.php` | Success/item/collection/paginated envelope. |
| `api/database/migrations/2026_12_09_000000_add_role_to_users_table.php` | Adds `users.role`. |
| `api/tests/Feature/CustomerAuthenticationTest.php` | Customer auth coverage, including no-Origin rejection, session fixation/CSRF rotation, cookie flags, and expiry. |
| `api/tests/Feature/BearerTokenAuthenticationTest.php` | Proves bearer tokens cannot authenticate customer endpoints and cannot cause logout 500s. |
| `apps/customer/src/services/authService.test.ts` | Frontend auth contract, 419 retry, and logout failure tests. |
| `docs/api/openapi.yaml` | OpenAPI 3.1 foundation. |
| `docs/project-management/M1_COMPLETION_REPORT.md` | This report. |

### Modified

| File | Change |
|---|---|
| `api/app/Models/User.php` | `ROLE_CUSTOMER` constant; `HasApiTokens` removed to enforce session-only auth. |
| `api/bootstrap/app.php` | `statefulApi()`, JSON error envelope, `X-Request-ID`, 405/419 mapping, guest redirect suppression for API, route-independent guest redirect. |
| `api/config/cors.php` | Exposes `X-Request-ID`. |
| `api/config/session.php`, `api/.env.example` | Set the customer idle-session default/example to 30 minutes. |
| `api/database/factories/UserFactory.php` | Factory user role is `customer`. |
| `api/routes/api.php` | Versioned auth routes, aliases, throttles, stateful-session guard and absolute-expiry middleware on current-user routes. |
| `api/tests/Feature/ApiAuthenticationTest.php` | Assertions updated to the nested error envelope. |
| `apps/customer/src/types/auth.ts` | `AuthUser.role`. |
| `apps/customer/src/context/AuthProvider.tsx` | Clears local auth only after a confirmed logout. |
| `apps/customer/src/services/authService.ts` | Treats logout `401` as success and retries once on `419` after CSRF bootstrap. |
| `apps/customer/src/App.auth.test.tsx` | Covers registration/login network failures and logout success/failure session preservation. |
| `apps/customer/src/test/apiMock.ts` | Mock error codes aligned to the real API (`unauthenticated`). |
| `apps/customer/src/test/authFixtures.ts` | Fixture includes `role: 'customer'` and lowercase API error codes. |
| `docs/api/API_DESIGN.md` | Implemented conventions, status, route table. |
| `docs/architecture/PROJECT_STRUCTURE.md` | Current API/CI/structure status. |
| `docs/project-management/BACKGROUND_SETUP_STATUS_REPORT.md` | Superseded-status note. |
| `docs/project-management/DECISION_REGISTER.md` | P1-14, P3-04, P3-13 updated; protection limitation recorded. |
| `docs/project-management/DEVELOPMENT_ROADMAP.md` | M1 status and current repository facts. |
| `docs/project-management/OPEN_QUESTIONS.md` | Repository-governance question marked resolved. |
| `docs/project-management/PHASE_3_COMPLETION_CHECKLIST.md` | M1 status, CI/protection/database items. |
| `docs/project-management/PHASE_3_TECHNICAL_READINESS_REPORT.md` | Post-approval M1 update; protection/DB/CI tables. |
| `docs/project-management/PROJECT_OVERVIEW.md` | Current implementation status. |
| `docs/project-management/REPOSITORY_AUDIT_REPORT.md` | 2026-12-08 snapshot kept; superseded-state note added. File encoding converted from Windows-1252 to valid UTF-8. |
| `data/recipes/reports/APPROVAL_HISTORY.md` | P2-16 recapture marked performed. |
| `data/recipes/reports/phase-2-approval-preparation/02_SOURCE_RECAPTURE_PLAN.md` | Recapture status corrected. |

No project dependency, lockfile, credential, or committed generated artifact was
added. The cached YAML package was used from a temporary validation directory, which
was removed after the check. The existing ignored `api/.env` had its non-secret
`SESSION_LIFETIME` value changed from 120 to 30 to match P3-06; it remains untracked
and no secret value was read or changed.

No files were deleted. The M1-specific inventory above is not the full worktree
inventory; the background-setup report lists all 57 current paths, including the
separate documentation and recipe-report reconciliation changes.

## 8. Verification results

| Check | Command | Result |
|---|---|---|
| Composer manifest | `composer validate --strict --no-check-publish` | **Valid** |
| Pint | `php vendor/bin/pint --test` | **Passed** (whole `api` tree). The earlier `bootstrap/app.php` failure was fixed as part of the touched file. Pint is still not wired into CI, so it is not a required gate. |
| Laravel tests | `php -d extension=php_pdo_sqlite.dll -d extension=php_sqlite3.dll vendor/bin/phpunit` | **OK — 30 tests, 176 assertions** |
| Frontend lint | `npm run lint` | **Clean** |
| Frontend tests | `npm run test` | **40 files, 218 tests passed** |
| Frontend build | `npm run build` | **Succeeded** (PWA generated; pre-existing 807 kB main-chunk warning remains) |
| OpenAPI | Cached `yaml` parse + internal-reference, operation, and route checks | **Passed**; 13 paths/operations, 73 internal references resolved, 13 unique operation IDs with responses, all 9 implemented versioned API routes match; CSRF separate and 3 catalog paths contract-only. Full OpenAPI meta-schema validation was not run. |
| Real HTTP auth/CSRF smoke | Disposable SQLite database and local PHP HTTP server in `APP_ENV=local`; no project database used | **Passed:** invalid CSRF `419`, invalid credentials `401`, invalid registration `422`, registration `201`, current-user `200`, logout `200`, post-logout `401`, login `200`, restored current-user `200`; verified the session cookie is HttpOnly. Temporary database and server files were removed. |
| Database | `php artisan migrate:status --database=pgsql`; `php artisan db:show --database=pgsql` | 5 migrations `Ran`; PostgreSQL 18.7, 10 tables; only framework/auth tables, no recipe/domain tables |
| Runtime role | transactional `rasalanka_app` insert/update then rollback | **Passed**, 0 rows remaining |
| Migration grants | `has_table_privilege` checks | App `SELECT` only; migrator has DML |
| Git state | `git status` | 42 modified tracked + 15 untracked paths in the combined background-setup worktree; nothing staged, committed or pushed |

Local note: this machine’s PHP 8.5 does not enable `pdo_sqlite`/`sqlite3` in `php.ini`,
so PHPUnit was run with explicit `-d extension=…` flags. CI enables both extensions, so
the committed `composer test` path is unaffected.

## 9. Remaining issues and deferred work

1. **Enforced branch protection is unavailable** while the repository is private on
   GitHub Free. Re-enable the `protect-main` ruleset after an owner-approved plan
   upgrade or alternative.
2. **M1 delivery is complete.** The above commit and CI run close the prior delivery gate. Step 2 changes remain uncommitted in the current worktree and have not run in remote CI.
3. **Recipe content remains gated:** M1 created no recipe-domain schema, routes, import or content release. The later Step 2 authorization created empty database tables only; source mapping, quantity decisions, imports and release remain gated.
4. **Deferred by scope:** admin frontend/RBAC/MFA, password reset/email verification,
   profile mutation, AI/provider integration, production configuration, E2E tests, and
   frontend bundle-size optimization.
5. **Deployment/browser verification:** local session cookie is HttpOnly/SameSite=Lax
   and not Secure over HTTP; HTTPS deployment must set `SESSION_SECURE_COOKIE=true`.
   Production origin, session-domain/SameSite compatibility, and real-browser CORS/CSRF
   behavior must be checked after domain selection. The Laravel PHPUnit environment
   bypasses CSRF verification; a separate live HTTP smoke test in `APP_ENV=local`
   confirmed a bad CSRF token returns 419 and valid session flows work, but this does
   not replace a real-browser check.
6. `docs/project-management/REPOSITORY_AUDIT_REPORT.md` needed an encoding conversion
   (Windows-1252 → UTF-8) to accept the status note; only its two curly quotes and the
   appended note changed.

## 10. Exclusion confirmation

No recipe-domain migration/table, recipe import or catalog population, quantity/serving
implementation, admin frontend/roles, AI/provider integration, production configuration,
workbook change, force-push/reset/history rewrite, dependency addition, credential
exposure or approved-decision change was performed **within M1**. The later separately
authorized Step 2 added empty schema only; M1's commit and push are recorded above.

## 11. Step 1 completion assessment

| Criterion | Result |
|---|---|
| Customer registration, login, logout, and current-user/session restoration | **Pass locally.** Backend feature tests and a live HTTP smoke test exercise the real Laravel endpoints and cookie session; frontend loads `/auth/me` at startup and has registration/login/logout flows. |
| Password hashing, server-assigned customer role, session fixation, cookie flags, session expiry, CSRF integration, CORS, throttling, unauthorized/bearer handling | **Pass for the implemented local scope.** Hash/role/session/cookie/expiry/unauthorized behavior has feature coverage; CORS preflight and no-Origin rejection are tested; live HTTP verified 419 for an invalid CSRF token and valid CSRF-backed auth requests; the frontend 419 retry is tested in the service. |
| Frontend API integration and failure handling | **Pass.** The production service targets the real `/api/v1` Laravel API with cookies/XSRF and no bearer/localStorage auth; UI integration tests cover invalid forms/credentials, restoration, network errors, logout failures, and expired sessions. |
| API contract | **Pass for bounded checks.** YAML parses, all references resolve, 13 operations have unique IDs/responses, and the nine live versioned routes match. A full OpenAPI meta-schema validator and browser-based end-to-end flow were not run; the separate live HTTP auth smoke passed. |
| Backend/frontend verification | **Pass:** 30 backend tests/176 assertions; 40 frontend test files/218 tests; Pint, Composer validation, ESLint, and production build pass. |
| Scope boundary | **Pass.** No recipe-domain implementation/import, admin app, AI, production infrastructure, or workbook change occurred. |

**Conclusion:** Step 1 met its local implementation/verification criteria and was delivered with successful CI; no critical/high-priority defect was found in the M1 authentication scope. This is not external security sign-off or production readiness. Step 2 was authorized separately and is reported in its own milestone document.

**Stopping for owner review.**
