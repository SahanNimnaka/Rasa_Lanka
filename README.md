# RasaLanka 2.0

RasaLanka is a mobile-first Sri Lankan recipe discovery and cooking guidance project. It has four parts that run together:

| Part | Folder | Default address |
|---|---|---|
| Laravel REST API (customers, admin, recipes, ingredients, recognition) | `api/` | http://localhost:8000 |
| Customer PWA (React 19, Vite, Tailwind 4) | `apps/customer/` | http://localhost:5173 |
| Admin dashboard (React 19, Vite, Tailwind 4) | `apps/admin/` | http://localhost:5174 |
| Ingredient recognition service (FastAPI + YOLO11n, 6 ingredients) | `services/recognition/` | http://127.0.0.1:8077 |

How they connect: both React apps call the API with Sanctum cookie sessions. The customer app's photo screen calls `POST /api/v1/ingredient-recognition`; the API forwards the photo to the recognition service and maps the result to catalogue ingredients. The admin app uses the MFA-protected `/api/v1/admin/*` routes.

## Run the whole project

Requirements: PHP 8.4+, Composer, Node.js 24, Python 3.10-3.13, and PostgreSQL (see `api/README.md`; SQLite also works for local trials).

```sh
# 1. API
cd api
cp .env.example .env            # set DB_*; RECOGNITION_ENABLED=true to use photo recognition
composer install
php artisan key:generate
php artisan migrate
php artisan admin:create you@example.com   # first admin (asks for a password)
php artisan recipes:import --publish       # 47 recipes from data/recipes/Sri_Lankan_Recipes_Master_Final.xlsx
php artisan serve               # http://localhost:8000

# 2. Recognition service (needs the model files, see services/recognition/README.md)
cd services/recognition
python -m venv .venv && .venv/bin/pip install -r requirements.txt   # Windows: .venv\Scripts\pip
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8077

# 3. Customer app
cd apps/customer
cp .env.example .env            # VITE_RECOGNITION_ENABLED=true to show photo suggestions
npm ci && npm run dev           # http://localhost:5173

# 4. Admin app
cd apps/admin
cp .env.example .env
npm ci && npm run dev           # http://localhost:5174
```

The model weights are not stored in Git. Copy `rasalanka6_yolo11n_v1_best.pt` and `thresholds.json` into `services/recognition/models/`.

## Deploy

Free hosting (Vercel for the two apps, Supabase for PostgreSQL and photos, one Oracle Cloud Always Free VM for the API and recognition): see [Free hosting](docs/deployment/FREE_HOSTING.md) and `deploy/`.

## Repository layout

```text
api/                   Laravel API
apps/customer/         Customer PWA
apps/admin/            Admin dashboard
services/recognition/  Ingredient recognition service (model files git-ignored)
data/recipes/          Recipe workbooks and reports (Sri_Lankan_Recipes_Master_Final.xlsx is imported)
docs/                  Project, API, database, security and architecture documents
research/              Scripts, datasets, reports and provenance
.github/workflows/     CI: API tests, customer and admin lint/test/build, recognition tests
```

## Recipe data

`php artisan recipes:import` loads `api/database/data/recipe_catalogue_v1.json`, which `research/scripts/export_recipe_catalogue.py` builds from `data/recipes/Sri_Lankan_Recipes_Master_Final.xlsx` (47 recipes, 744 ingredient lines, steps and sources). It can be re-run safely. Recipes are marked `unreviewed` because the workbook records that expert validation of quantities is still pending; `--publish` makes them visible in the customer app.

## Checks

```sh
cd api && composer test
cd apps/customer && npm run lint && npm test && npm run build
cd apps/admin && npm run lint && npm test && npm run build
cd services/recognition && pip install -r requirements-dev.txt && python -m pytest -q
```

CI runs all of these on every pull request and on pushes to `main`. Do not commit `.env` files, secrets or model weights.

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