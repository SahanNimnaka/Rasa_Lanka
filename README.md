# RasaLanka 2.0

RasaLanka is a mobile-first Sri Lankan recipe discovery and cooking guidance project. The repository contains a customer PWA, a Laravel API foundation, project documentation, and recipe research deliverables. The admin application and recipe-domain API are not implemented.

## Current status

- **Customer PWA:** React 19, TypeScript, Vite 8, Tailwind CSS 4, and PWA support. Source and tests are in `apps/customer/`; lint, test, and production build checks pass.
- **Admin application:** Pending. See [`apps/admin/README.md`](apps/admin/README.md).
- **REST API:** Laravel 13 foundation with customer registration/login/logout/current-user routes, stateful Sanctum sessions, response envelopes, and OpenAPI documentation. Email verification, password reset, admin auth, and recipe-domain routes remain unimplemented. See [`api/README.md`](api/README.md).
- **Database:** PostgreSQL framework/Sanctum migrations and a customer-role migration have been applied locally. No recipe/catalog/pantry tables or imports exist.
- **Recipe data:** The authoritative source workbook and review workbooks are preserved in `data/recipes/`. Recipe release, corrections, schema, and import remain gated by the recorded evidence and approvals.
- **Current delivery:** The supplied M1 findings (logout failure handling, missing Origin/Referer, bearer-token authentication, and OpenAPI mismatches) were mapped to code/tests and verified locally. Changes remain uncommitted; owner review and authorization are still required before delivery or another milestone.
- **Research artifacts:** Scripts, workbook exports, derived datasets, analysis notes, and provenance records are under `research/`.

## Repository layout

```text
apps/customer/       Implemented customer PWA
apps/admin/          Reserved; implementation pending
api/                 Reserved; implementation pending
data/recipes/        Recipe workbooks and reports
docs/                Project, API, database, security, and architecture documents
 research/           Scripts, datasets, reports, and provenance
.github/workflows/   Active CI workflow (API tests and customer lint/tests/build)
```

## Customer application setup

Use Node.js 24 and npm. From `apps/customer/`:

```sh
npm ci
npm run dev
```

Available checks:

```sh
npm test
npm run lint
npm run build
```

Set local environment values using the sanitized `apps/customer/.env.example` as a guide. Do not commit `.env` files or secrets.

## Documentation

- [Project overview](docs/project-management/PROJECT_OVERVIEW.md)
- [Project structure](docs/architecture/PROJECT_STRUCTURE.md)
- [Development roadmap](docs/project-management/DEVELOPMENT_ROADMAP.md)
- [Technology stack](docs/architecture/TECH_STACK.md)
- [API design](docs/api/API_DESIGN.md)
- [Database design](docs/database/DATABASE_DESIGN.md)
- [Security requirements](docs/security/SECURITY_REQUIREMENTS.md)
- [Recipe workbook audit](data/recipes/reports/RECIPE_WORKBOOK_AUDIT_REPORT.md)
- [Recipe reconciliation](data/recipes/reports/RECIPE_RECONCILIATION_REPORT.md)
- [Background setup final report](docs/project-management/BACKGROUND_SETUP_FINAL_REPORT.md)
- [Recipe data dictionary and mapping proposal](docs/database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md)

## Recipe data handling

The workbook files and research outputs are retained as supplied. Their presence does not indicate identity approval, expert validation, or authorization to import. Do not modify recipe quantities, reconcile identities, or import records without the required approvals.