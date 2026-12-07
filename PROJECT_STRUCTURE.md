# RasaLanka 2.0 — Proposed Project Structure

**Status:** Illustrative target layout, not created in the empty repository.

```text
Rasa_Lanka/
├── apps/
│   ├── customer/                 # React + TypeScript mobile-first PWA
│   └── admin/                    # Separate React + TypeScript admin website
├── packages/
│   ├── api-client/               # Shared HTTP/session/error handling, if reuse warrants it
│   ├── api-contracts/            # Generated/validated shared API types; avoid hand-drift
│   └── ui/                       # Optional common low-level components only
├── api/                          # Laravel REST API
│   ├── app/
│   │   ├── Http/Controllers/Api/V1/
│   │   ├── Http/Requests/
│   │   ├── Http/Resources/
│   │   ├── Models/
│   │   ├── Policies/
│   │   ├── Services/
│   │   └── Support/
│   ├── database/
│   │   ├── migrations/
│   │   ├── seeders/              # Reference data only until verified recipe import
│   │   └── factories/            # Test fixtures, never production content
│   ├── routes/
│   └── tests/
├── docs/                         # Product/architecture/API/security decisions
├── .github/workflows/            # CI and deployment checks, if GitHub Actions selected
└── README.md                     # Setup, architecture, development, operations links
```

The ten requested analysis documents currently belong at the repository root for discoverability. If the owner prefers `docs/`, move them only after deciding the convention.

## Frontend boundaries

Suggested customer areas: `auth`, `profile`, `pantry`, `recognition-mock`, `catalog`, `recommendations`, `recipe-detail`, `cooking`, and `media`.

Suggested admin areas: `auth`, `dashboard`, `customers`, `recipes`, `ingredients`, `categories`, `videos`, `profile`, `settings`, and `activity`.

Keep route/layout code separate from API contracts, data fetching, form schemas, and presentation components. Avoid an app-wide state framework until the product demonstrates a state-management need beyond local UI state and server-state caching.

## Backend boundaries

- `Http/Controllers`: translate HTTP to application operations; keep business rules out of controllers.
- `Http/Requests`: validation and authorization for input boundaries.
- `Http/Resources`: stable JSON representation; never serialize sensitive model fields implicitly.
- `Policies`: resource-level authorization, including ownership and admin permissions.
- `Services` or domain actions: transactional recipe changes, recommendations, upload lifecycle, and replaceable recognition boundary.
- `Models`: relationships, casts, and narrowly scoped persistence behavior.
- `database/migrations`: schema changes only after approval; none created during analysis.
- `tests/Feature`: API/auth/RBAC/upload/validation behavior; `tests/Unit`: focused domain calculations/ports.

Avoid creating a generic repository layer for every Eloquent model unless it provides actual abstraction value.

## Repository/package management

Recommendation: npm workspaces for the two frontends and shared TypeScript packages, with separate `package.json`/lock coordination as decided; Laravel Composer project under `api/` with its own `composer.lock`. Keep frontend and PHP toolchains independently reproducible. Choose exact workspace/lockfile policy before scaffolding.

Generated artifacts, `.env`, secrets, uploaded media, database dumps, and production data must not be committed. Include example configuration without credentials only after implementation begins.

## Test placement

- Frontend unit/component tests alongside feature/components or in `__tests__`, consistently.
- Playwright critical journeys under a dedicated E2E directory.
- Laravel unit/feature suites under standard `api/tests`.
- CI should build/lint/type-check both apps and run backend/frontend tests; separate integration/E2E runs against disposable services or controlled staging.

## Deferred source-data ingestion

Do not place recipe data in seeds or create import scripts until the available workbooks are reconciled, mapped, and approved by the owner. Once approved, source workbooks and import reports need an agreed private location and retention/version policy; do not commit source files if licensing/privacy says not to.

## Review findings — repository and environment preparation

### Monorepo assessment

For one student team delivering two React SPAs and one Laravel API, a monorepo is recommended: a single issue/PR view, coordinated API contract changes, shared CI, and one release history. Keep PHP/Composer and Node workspaces independently lockfile-managed. Do not force Laravel into the npm workspace. Separate repositories are still reasonable if different teams/permissions or independent release governance are required; they add cross-repository contract and version coordination.

Keep the shared frontend package set small. `api-contracts` should be generated from an approved OpenAPI contract or carefully versioned; avoid manually duplicating API types and server schemas. `packages/ui` is optional and should be created only when the two apps actually share components.

### Suggested frontend/backend module layout refinement

```text
apps/customer/src/features/{auth,profile,pantry,recognition,catalog,recommendations,cooking}
apps/admin/src/features/{auth,dashboard,customers,recipes,ingredients,categories,videos,profile,settings}
api/app/Domain/{Identity,Catalog,Pantry,Recommendations,Media,Audit}
api/app/Http/{Controllers/Api/V1,Requests,Resources}
api/tests/{Feature,Unit}
e2e/
```

This is a naming option, not a requirement to create a domain-driven architecture or a repository abstraction. Keep app boundaries understandable and let the team choose Laravel's normal conventions unless domain size warrants extra folders.

### Git and repository workflow recommendation

- Confirm the GitHub repository owner/access and initialize/clone only after approval. At review time GitHub returned no branches and a 409 empty-repository response for commits; local `git` is not installed/on PATH and this directory is not a worktree.
- Protect `main`; use short-lived `feature/<ticket>-<topic>` branches and pull requests. Require CI checks and at least one reviewer where team size allows. Use squash or merge commits consistently; never force-push/rewrite shared history.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) are a useful optional convention, not a GitHub requirement. Include concise scope and issue reference when available.
- Commit each validated milestone as the brief requests, but do not claim a push before the remote confirms it. Use tags/releases for approved milestone snapshots if desired.
- Keep documentation at the root for easy project review unless the owner approves moving it to `docs/`. Link to the authoritative API/architecture decision records rather than duplicating content.

### `.gitignore` and environment handling

Before development (not now), add standard ignores for:

- `.env`, `.env.*` except a non-secret `.env.example`, local secrets/certificates, credentials and private keys.
- `node_modules/`, frontend build output, Vite/PWA generated caches, coverage, Playwright artifacts, and local test output.
- PHP `vendor/`, Composer caches, Laravel logs/cache/session/view output and user-upload storage.
- PostgreSQL dumps/backups, local database files, temporary workbook imports/reports containing private data, and media.
- IDE/OS noise while retaining team-shared editor settings only by agreement.

Keep public frontend variables non-secret (they are embedded in client bundles). Store API credentials, database passwords, session keys, storage/API provider keys, and signing secrets in platform/GitHub environment secrets with least privilege; never use `.env.example` for real values. Separate dev/test/staging/prod variables and rotate leaked credentials.

### Local environment readiness (observed)

At review time `node`, `npm`, `php`, `composer`, `psql`, `docker`, and `git` were not found on PATH. Do not install them until development is approved. After approval, choose supported Node 24, PHP 8.5 with `pdo_pgsql` and other required extensions, Composer, PostgreSQL 18 latest minor or an approved Docker/managed dev database, and Git. Pin runtime versions in CI/devcontainer/tool-version files after compatibility decisions; do not assume globally installed tooling.
