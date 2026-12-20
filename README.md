<div align="center">

# RasaLanka 2.0

**Sri Lankan recipe discovery and cooking guidance, with AI ingredient recognition**

Final Year Project · Customer PWA · Admin dashboard · Flutter mobile app · Laravel API · YOLO11 recognition service

![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.4%2B-777BB4?logo=php&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Flutter](https://img.shields.io/badge/Flutter-mobile-02569B?logo=flutter&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-YOLO11-009688?logo=fastapi&logoColor=white)

</div>

---

## Overview

RasaLanka helps people cook authentic Sri Lankan food with what they already have. Customers take a photo of their ingredients, the recognition service suggests what it sees, and the app recommends recipes they can make, shows what is missing, scales quantities to the number of servings, and guides them step by step while cooking.

Administrators manage the recipe catalogue, ingredients, categories, media, users and roles from a separate, MFA-protected dashboard.

The catalogue focuses on six core ingredients: **Brinjal, Chicken, Jackfruit, Parippu, Potato and Pumpkin**. It holds 47 curated recipes with 744 ingredient lines.

## Features

### Customer app (PWA and Flutter)
- Registration, sign-in, email verification and password reset
- **Photo ingredient recognition.** Suggestions are shown for the customer to confirm, never added automatically
- Pantry: add, edit and remove the ingredients you have
- Recipe recommendations ranked by what you can cook now, with missing ingredients listed
- Search and browse by category, with recipe details, photos and videos
- Serving scaling that keeps the original quantities and units
- Guided cooking mode with ordered steps
- Cooking history, preferences and profile management
- Installable PWA with offline-cached app shell

### Admin dashboard
- Password sign-in plus TOTP multi-factor authentication
- Role-based access (Super Admin, Content Admin, Support Admin)
- Recipe create, edit and publish workflow with ingredients, steps and media
- Ingredient and category management
- User management, activity and audit logs, reports and settings

### Ingredient recognition service
- FastAPI service running a custom-trained **YOLO11s** detector (six classes)
- Per-class thresholds, with low-confidence detections returned separately as "uncertain"
- Photos are processed in memory and never written to disk
- Private: only the Laravel API can call it, using a shared key

## Architecture

```text
 ┌───────────────────┐   ┌───────────────────┐   ┌───────────────────┐
 │ Customer PWA      │   │ Admin dashboard   │   │ Flutter mobile    │
 │ React 19 + Vite   │   │ React 19 + Vite   │   │ app               │
 └─────────┬─────────┘   └─────────┬─────────┘   └─────────┬─────────┘
           │   HTTPS, Sanctum session cookies / tokens     │
           └───────────────────────┼───────────────────────┘
                                   ▼
                     ┌──────────────────────────┐
                     │ Laravel 13 REST API      │──────► PostgreSQL
                     │ /api/v1, OpenAPI spec    │──────► Object storage (photos)
                     └────────────┬─────────────┘──────► Brevo (email)
                                  │ internal HTTP + key
                                  ▼
                     ┌──────────────────────────┐
                     │ Recognition service      │
                     │ FastAPI + YOLO11s (CPU)  │
                     └──────────────────────────┘
```

## Tech stack

| Layer | Technology |
|---|---|
| Customer web | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router, Axios, vite-plugin-pwa |
| Admin web | React 19, TypeScript, Vite 8, Tailwind CSS 4 |
| Mobile | Flutter (Android and iOS) |
| API | Laravel 13, PHP 8.4+, Laravel Sanctum, PHPUnit |
| Database | PostgreSQL 18 (SQLite for tests) |
| Machine learning | Ultralytics YOLO11s, PyTorch, FastAPI, Uvicorn |
| Storage and email | S3-compatible object storage, Brevo SMTP |
| CI/CD | GitHub Actions; Docker images for the API and recognition service |

## Machine learning model

| | |
|---|---|
| Model | YOLO11s object detector (`rasalanka6-yolo11s-v2`), input size 640 |
| Classes | brinjal, chicken, jackfruit, parippu, potato, pumpkin |
| Training data | About 13,400 public CC BY 4.0 photos (Roboflow Universe, Wikimedia Commons), plus about 2,000 negative photos of other produce and lookalike pulses |
| Test mAP50 | **0.86** overall: brinjal 0.95, chicken 0.93, parippu 0.95, pumpkin 0.84, potato 0.78, jackfruit 0.74 |
| Photo-level precision and recall | About 0.96 to 0.98 per class |

Known limitations: the model is trained on raw ingredients, not cooked curries. A large brown onion can be mistaken for pumpkin. Parippu has the least training data. The app therefore presents results as suggestions for the user to confirm.

Model weights are not stored in Git.

## Repository structure

```text
api/                   Laravel REST API (auth, recipes, pantry, recommendations, admin, recognition proxy)
apps/customer/         Customer PWA (React)
apps/admin/            Admin dashboard (React)
apps/mobile/           Customer mobile app (Flutter)
services/recognition/  Ingredient recognition service (FastAPI + YOLO)
deploy/                Production deployment (Docker Compose, Caddy, env templates)
data/recipes/          Recipe workbooks and data-quality reports
docs/                  Architecture, API, database, security and project documents
research/              Data preparation scripts, datasets and provenance
.github/workflows/     CI for all four parts
```

## Getting started

### Prerequisites
PHP 8.4+, Composer, Node.js 24, Python 3.10 to 3.13, PostgreSQL 18 (SQLite works for local trials), and Flutter for the mobile app.

### 1. API
```bash
cd api
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate
php artisan admin:create you@example.com
php artisan recipes:import --publish
php artisan nutrition:import
php artisan serve                      # http://localhost:8000
```

### 2. Recognition service
```bash
cd services/recognition
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
# copy the model files into services/recognition/models/
uvicorn app.main:app --host 127.0.0.1 --port 8077
```
Then set `RECOGNITION_ENABLED=true` in `api/.env`.

### 3. Customer and admin apps
```bash
cd apps/customer && cp .env.example .env && npm ci && npm run dev   # http://localhost:5173
cd apps/admin    && cp .env.example .env && npm ci && npm run dev   # http://localhost:5174
```

### 4. Mobile app
```bash
cd apps/mobile
flutter pub get
flutter run
```

## Testing

```bash
cd api && composer test
cd apps/customer && npm run lint && npm test && npm run build
cd apps/admin && npm run lint && npm test && npm run build
cd services/recognition && pip install -r requirements-dev.txt && python -m pytest -q
```

GitHub Actions runs all four suites on every pull request and on every push to `main`.

## Deployment

The project is designed to run entirely on free tiers:

| Component | Platform |
|---|---|
| Customer and admin web apps | Vercel |
| PostgreSQL and photo storage | Supabase |
| API, scheduler and recognition service | Oracle Cloud Always Free (Arm VM, Docker Compose, Caddy HTTPS) |
| Transactional email | Brevo |

See [docs/deployment/FREE_HOSTING.md](docs/deployment/FREE_HOSTING.md) for the step-by-step guide.

## Security

- Stateful Sanctum authentication with CSRF protection and secure, HTTP-only cookies
- Mandatory MFA and least-privilege roles for administrators
- Server-side validation and ownership checks on every protected endpoint
- Customer ingredient photos stored privately and deleted after 24 hours
- No secrets in the repository; configuration comes only from environment variables
- Security headers (HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy) on both web apps

## Documentation

- [Project overview](docs/project-management/PROJECT_OVERVIEW.md)
- [System architecture](docs/architecture/SYSTEM_ARCHITECTURE.md)
- [API design](docs/api/API_DESIGN.md)
- [Database design](docs/database/DATABASE_DESIGN.md)
- [Security requirements](docs/security/SECURITY_REQUIREMENTS.md)
- [Development roadmap](docs/project-management/DEVELOPMENT_ROADMAP.md)

## Data and acknowledgements

Recipe data comes from a curated Sri Lankan recipe workbook. Recipes are marked unreviewed until expert validation of quantities is complete. Training images come from Roboflow Universe and Wikimedia Commons under CC BY 4.0, and the dataset provenance is recorded in `research/`.

## Author

**Sahan Nimnaka**: [@SahanNimnaka](https://github.com/SahanNimnaka)

Developed as a Final Year Project.

## License

This repository is part of an academic project. All rights reserved unless a license file states otherwise.
