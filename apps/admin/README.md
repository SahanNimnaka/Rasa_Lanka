# RasaLanka admin app

React 19 + TypeScript + Vite + Tailwind CSS 4 admin dashboard for the
RasaLanka API: dashboard stats, customers (view, suspend, reactivate) and
recipes (create, edit, publish/unpublish, archive/restore, images and videos).

## Run

```bash
cd apps/admin
cp .env.example .env        # VITE_API_URL=http://localhost:8000
npm ci
npm run dev                 # http://localhost:5174
```

The API must allow this origin (already in `api/.env.example`):

```
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
SANCTUM_STATEFUL_DOMAINS=localhost:5173,localhost:5174
```

## First admin account

```bash
cd api
php artisan admin:create you@example.com          # asks for a password
```

Sign in at http://localhost:5174 with that email and password.

An authenticator-app step (MFA) is available but off by default. To turn it
on, set `ADMIN_MFA_REQUIRED=true` in `api/.env`; the sign-in page then asks
for a 6-digit code and walks a new admin through setup.

## Checks

```bash
npm run lint
npm run test
npm run build
```
