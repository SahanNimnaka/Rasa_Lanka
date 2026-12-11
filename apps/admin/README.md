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

Sign in at http://localhost:5174. Every admin route needs MFA, so on the
first sign-in enter any 6 digits (or click "First time? Set up
authenticator"), add the setup key to an authenticator app, confirm a code,
and save the recovery codes shown once.

## Checks

```bash
npm run lint
npm run test
npm run build
```
