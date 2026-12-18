# RasaLanka 2.0 — Repository Structure

**Status (verified 2026-12-09; mobile decision added 2026-12-14):** M1 customer auth is committed and CI-verified. Step 2 database schema is implemented and applied to PostgreSQL 18.7; recipe tables remain empty. Email verification/password reset, admin application, recipe APIs/import, and publication remain unimplemented. Step 2 changes are local and uncommitted; no remote CI has run on them. The Flutter customer app is owner-approved under P4-06 but is **proposed only**: no `apps/mobile/` directory, Flutter project, package, or test exists.

The tree below is a simplified target/current map. The React customer app has source, tests, assets, PWA configuration, manifests, lockfile, and installed dependencies. The API has a Laravel scaffold, Composer lock/vendor, Sanctum, customer auth routes, OpenAPI foundation, framework/Sanctum migrations, and Step 2 database migrations/models/tests. Recipe/catalog tables are schema-only and empty; domain routes and imports are absent. Admin contains a pending-status README only. The mobile tree is shown for planning and must not be created until separately authorized.

```text
Rasa_Lanka/
├── apps/
│   ├── customer/                    # React 19 + TypeScript + Vite 8 PWA
│   │   ├── public/
│   │   ├── src/                     # Components, pages, services, tests, types
│   │   ├── design-reference/
│   │   ├── package.json
│   │   └── package-lock.json
│   ├── mobile/                      # PROPOSED Flutter/Dart customer app; not created
│   │   ├── lib/
│   │   │   ├── core/                # Config, theme, errors, secure storage, shared widgets
│   │   │   ├── features/            # Auth, profile, ingredients, recognition, recipes, cooking
│   │   │   ├── services/            # API client, auth/token service, media/upload
│   │   │   └── routing/             # Router, guards, deep links
│   │   ├── assets/
│   │   ├── android/
│   │   ├── ios/
│   │   └── pubspec.yaml             # Proposed; no Flutter dependency is installed
│   └── admin/                       # React 19 + TypeScript + Vite 8 admin SPA
│       ├── src/                     # Components, pages, services, tests, types
│       ├── package.json
│       └── package-lock.json
├── api/                             # Laravel API; auth foundation present; recipe domain pending
├── data/recipes/
│   ├── reports/                     # Reconciliation and workbook audit reports
│   └── source-copies/               # Preserved source workbook copies
├── docs/
│   ├── architecture/
│   ├── api/
│   ├── database/
│   ├── project-management/
│   ├── requirements/
│   └── security/
├── research/
│   ├── datasets/                    # Workbook exports and derived/reconciliation data
│   ├── provenance/
│   ├── reports/working-analysis/
│   └── scripts/
├── .github/workflows/ci.yml         # Active API + customer CI
├── .gitignore
└── README.md
```

Project documentation is grouped under `docs/`; recipe workbooks and their reconciliation reports are grouped under `data/recipes/`. Research scripts and derived analysis artifacts remain separate from application source.
## Frontend boundaries

Suggested React customer areas: `auth`, `profile`, `pantry`, `recognition-mock`, `catalog`, `recommendations`, `recipe-detail`, `cooking`, and `media`.

Suggested Flutter customer areas (proposed): `auth`, `onboarding`, `profile`, `ingredients`, `recognition`, `catalog`, `recommendations`, `recipe-detail`, `cooking`, and `media`. A conventional Flutter split is `lib/core/`, `lib/features/`, `lib/services/`, `lib/routing/`, `assets/`, `android/`, and `ios/`. Do not create these folders in this task.

Suggested admin areas: `auth`, `dashboard`, `customers`, `recipes`, `ingredients`, `categories`, `videos`, `profile`, `settings`, and `activity`.

Keep route/layout code separate from API contracts, data fetching, form schemas, and presentation components. Avoid an app-wide state framework until the product demonstrates a state-management need beyond local UI state and server-state caching. Flutter state management, navigation, storage, and HTTP packages are not selected in this documentation and require an M0/M1 decision.

## Backend boundaries

- `Http/Controllers`: translate HTTP to application operations; keep business rules out of controllers.
- `Http/Requests`: validation and authorization for input boundaries.
- `Http/Resources`: stable JSON representation; never serialize sensitive model fields implicitly.
- `Policies`: resource-level authorization, including ownership and admin permissions.
- `Services` or domain actions: transactional recipe changes, recommendations, upload lifecycle, and replaceable recognition boundary.
- `Models`: relationships, casts, and narrowly scoped persistence behavior.
- `database/migrations`: M1 authentication baseline plus owner-authorized Step 2 access/catalog schema; imports and feature behavior remain separately gated.
- `tests/Feature`: API/auth/RBAC/upload/validation behavior; `tests/Unit`: focused domain calculations/ports.

Avoid creating a generic repository layer for every Eloquent model unless it provides actual abstraction value.

## Repository/package management

Keep independent frontend, Flutter, and PHP manifests/lockfiles; do not force Laravel into an npm workspace. A shared frontend workspace/package is optional and should be introduced only when needed. The current repository does not use npm workspaces. When authorized, the Flutter app uses `pubspec.yaml`/`pubspec.lock`; no package is selected or installed by this document.

Generated artifacts, `.env`, secrets, uploaded media, database dumps, and production data must not be committed. Include example configuration without credentials only after implementation begins.

## Test placement

- Frontend unit/component tests alongside feature/components or in `__tests__`, consistently.
- Playwright critical journeys under a dedicated E2E directory.
- Laravel unit/feature suites under standard `api/tests`.
- Flutter unit/widget tests under `apps/mobile/test/` and integration flows under `apps/mobile/integration_test/` when the app is authorized and scaffolded.
- CI currently runs on pushes to `main` and on manual dispatch: Laravel API tests on SQLite in-memory plus customer lint, tests and production build. Mobile CI is not configured because no mobile app exists. Integration/E2E runs against disposable services or controlled staging remain deferred.

## Deferred source-data ingestion

Do not place recipe data in seeds or create import scripts until the available workbooks are reconciled, mapped, and approved by the owner. Once approved, source workbooks and import reports need an agreed private location and retention/version policy; do not commit source files if licensing/privacy says not to.

## Review findings — repository and environment preparation

### Monorepo assessment

For one student team delivering two React web SPAs, one Flutter mobile app, and one Laravel API, a monorepo is recommended: a single issue/PR view, coordinated API contract changes, shared CI, and one release history. Keep PHP/Composer, Node, and Flutter/Dart packages independently lockfile-managed. Do not force Laravel into the npm workspace or make the Flutter app an npm package. Separate repositories are still reasonable if different teams/permissions or independent release governance are required; they add cross-repository contract and version coordination.

Keep the shared frontend package set small. `api-contracts` should be generated from an approved OpenAPI contract or carefully versioned; avoid manually duplicating API types and server schemas. `packages/ui` is optional and should be created only when the two apps actually share components.

### Suggested frontend/backend module layout refinement

```text
apps/customer/src/features/{auth,profile,pantry,recognition,catalog,recommendations,cooking}
apps/mobile/lib/features/{auth,onboarding,profile,ingredients,recognition,catalog,recommendations,recipe_detail,cooking}
apps/mobile/lib/{core,services,routing}
apps/admin/src/features/{auth,dashboard,customers,recipes,ingredients,categories,videos,profile,settings}
api/app/Domain/{Identity,Catalog,Pantry,Recommendations,Media,Audit}
api/app/Http/{Controllers/Api/V1,Requests,Resources}
api/tests/{Feature,Unit}
e2e/
```

This is a naming option, not a requirement to create a domain-driven architecture or a repository abstraction. Keep app boundaries understandable and let the team choose Laravel's normal conventions unless domain size warrants extra folders.

### Git and repository workflow recommendation

- Preserve the existing Git worktree, `main` branch, and configured `origin`; review changes before any commit or push.
- Owner decision recorded 2026-12-09 (P1-14/P3-13): direct commits/pushes to `main`; no PR or mandatory reviewer; automated CI on pushes to `main`; force pushes and branch deletion must be blocked. The repository was made private on 2026-12-09 and CI is active. GitHub Free disables repository rulesets on private repositories, so `main` is currently `protected=false`; this limitation is recorded in the decision register and Phase 3 reports. Force-push and history rewriting remain prohibited regardless.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) are a useful optional convention, not a GitHub requirement. Include concise scope and issue reference when available.
- Commit each validated milestone as the brief requests, but do not claim a push before the remote confirms it. Use tags/releases for approved milestone snapshots if desired.
- Keep documentation in the established `docs/` sections. Link to the authoritative API/architecture decision records rather than duplicating content.

### `.gitignore` and environment handling

Before development (not now), add standard ignores for:

- `.env`, `.env.*` except a non-secret `.env.example`, local secrets/certificates, credentials and private keys.
- `node_modules/`, frontend build output, Vite/PWA generated caches, coverage, Playwright artifacts, and local test output.
- Flutter/Dart build output and caches (`.dart_tool/`, `build/`, `.flutter-plugins*`, generated platform files where appropriate), local signing keys, keystores, provisioning profiles, and `google-services.json`/`GoogleService-Info.plist` if introduced.
- PHP `vendor/`, Composer caches, Laravel logs/cache/session/view output and user-upload storage.
- PostgreSQL dumps/backups, local database files, temporary workbook imports/reports containing private data, and media.
- IDE/OS noise while retaining team-shared editor settings only by agreement.

Keep public frontend variables non-secret (they are embedded in client bundles). Store API credentials, database passwords, session keys, storage/API provider keys, and signing secrets in platform/GitHub environment secrets with least privilege; never use `.env.example` for real values. Separate dev/test/staging/prod variables and rotate leaked credentials.

### Local environment readiness (observed)

The React customer manifest/lockfile and Laravel scaffold exist. Verified local tools: Node 24.23.0/npm 11.21.3, PHP 8.5.13/Composer 2.11.3, Laravel 13.45.0. Flutter/Dart and Android/iOS toolchains have not been installed, verified, or used, and no mobile project exists. PostgreSQL services are configured to installations whose server binaries report 18.7 and 19.0; SQL confirmation of the selected app connection remains pending. Docker and `psql` are not on PATH. These observations do not approve package changes, schema work, or new implementation; choose CI/deployment pins before those activities.
