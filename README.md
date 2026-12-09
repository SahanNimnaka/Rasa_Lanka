# RasaLanka 2.0

RasaLanka is a mobile-first Sri Lankan recipe discovery and cooking guidance project. The repository currently contains the customer PWA, project and architecture documentation, and recipe research deliverables. The admin application and Laravel API are reserved for later implementation.

## Current status

- **Customer PWA:** React 19, TypeScript, Vite 8, Tailwind CSS 4, and PWA support. Source and tests are in `apps/customer/`.
- **Admin application:** Pending. See [`apps/admin/README.md`](apps/admin/README.md).
- **REST API:** Pending. The approved direction is Laravel 13 with PHP 8.5, PostgreSQL 18, Sanctum, and role-based access control. See [`api/README.md`](api/README.md).
- **Recipe data:** Workbooks and reconciliation deliverables are preserved in `data/recipes/`. Recipe import remains pending approval and validation.
- **Research artifacts:** Scripts, workbook exports, derived datasets, analysis notes, and provenance records are under `research/`.

## Repository layout

```text
apps/customer/       Implemented customer PWA
apps/admin/          Reserved; implementation pending
api/                 Reserved; implementation pending
data/recipes/        Recipe workbooks and reports
 docs/               Project, API, database, security, and architecture documents
 research/           Scripts, datasets, reports, and provenance
 .github/workflows/  Workflow location; CI configuration pending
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

## Recipe data handling

The workbook files and research outputs are retained as supplied. Their presence does not indicate identity approval, expert validation, or authorization to import. Do not modify recipe quantities, reconcile identities, or import records without the required approvals.