# Deploying RasaLanka on Render

This follows decision P3-02 (Render, Singapore) with one change: the two
frontends are Render static sites instead of Cloudflare Pages, so the whole
stack lives in one Blueprint (`render.yaml` at the repository root).

## What the Blueprint creates

| Render resource | Type | Source | Plan in `render.yaml` |
|---|---|---|---|
| `rasalanka-api` | Docker web service | `api/Dockerfile` (PHP 8.4, NGINX + PHP-FPM) | `0.5c-512mb` |
| `rasalanka-api-prune` | Docker cron job, hourly | same image, `php artisan ingredient-images:prune` | `0.5c-512mb` |
| `rasalanka-recognition` | Docker private service | `services/recognition/Dockerfile` (CPU PyTorch + YOLO) | `1c-2g` |
| `rasalanka-db` | PostgreSQL 18 | managed | `0.1c-256mb` |
| `rasalanka-customer` | Static site | `apps/customer` build | free |
| `rasalanka-admin` | Static site | `apps/admin` build | free |

Check current prices on Render before applying. The recognition service needs
about 2 GB RAM for YOLO11s; the v1 YOLO11n model may fit a smaller plan.

## Before the first deploy

1. **Domain.** Login uses Sanctum cookies, which only work when the apps and
   the API share one registrable domain. `*.onrender.com` addresses cannot do
   this. Pick a domain you own and plan three subdomains, for example
   `app.example.lk` (customer), `admin.example.lk` and `api.example.lk`.
2. **Object storage.** Create a private Cloudflare R2 bucket and an API token
   with read/write access to it. Photos are streamed through the API, so the
   bucket stays private.
3. **Email.** A Brevo account with a verified sender for your domain, and its
   SMTP login and key (not the API key).
4. **Model weights.** Upload `rasalanka6_yolo11s_v2_best.pt` and
   `thresholds_v2.json` (from `D:\rasalanka-ml\runs\rl6_yolo11s_v2\`)
   somewhere the container can download them: a GitHub release on this
   repository (then also set `MODEL_DOWNLOAD_TOKEN`, a fine-grained token with
   read access to its contents), or the R2 bucket with a presigned URL. To
   use the v1 model instead, see the comment in `render.yaml`.
5. **APP_KEY.** Run `php artisan key:generate --show` locally and keep the
   `base64:...` value.
6. **Recognition key.** Any long random string, for example
   `openssl rand -hex 32`. The API and the recognition service get the same value.

## Apply the Blueprint

Render dashboard → **New → Blueprint** → pick this repository and branch.
Render asks for every `sync: false` value:

| Key | Value |
|---|---|
| `APP_KEY` (api and cron) | the `base64:...` value |
| `APP_URL` (api and cron) | `https://api.example.lk` |
| `FRONTEND_URL` | `https://app.example.lk` |
| `CORS_ALLOWED_ORIGINS` | `https://app.example.lk,https://admin.example.lk` |
| `SANCTUM_STATEFUL_DOMAINS` | `app.example.lk,admin.example.lk` |
| `SESSION_DOMAIN` | `.example.lk` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (api and cron) | R2 token |
| `AWS_BUCKET` (api and cron) | bucket name |
| `AWS_ENDPOINT` (api and cron) | `https://<account-id>.r2.cloudflarestorage.com` |
| `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS` | Brevo SMTP login, key and sender |
| `RECOGNITION_API_KEY` (api and recognition) | the shared random string |
| `RECOGNITION_MODEL_URL`, `RECOGNITION_THRESHOLDS_URL` | download URLs of the two model files |
| `MODEL_DOWNLOAD_TOKEN` | only for private download URLs, otherwise leave empty |
| `VITE_API_URL` (customer and admin) | `https://api.example.lk` |

Then, for each of `rasalanka-api`, `rasalanka-customer` and `rasalanka-admin`,
add the custom domain in **Settings → Custom Domains** and create the DNS
records Render shows. Rebuild the two static sites after the domains are live.

## After the first deploy

The API runs migrations itself on every deploy (`AUTORUN_LARAVEL_MIGRATION`).
Open the API service's **Shell** and run, once:

```sh
php artisan admin:create you@example.com
php artisan recipes:import --publish
```

Never run `php artisan db:seed` in production: the seeder creates a test user.

Checks:

- `https://api.example.lk/up` returns 200.
- In the recognition service's logs, `fetch_models: saved ...` appears, and
  the API's `POST /api/v1/ingredient-recognition` returns suggestions.
- Sign in on `https://admin.example.lk`, enrol MFA (`ADMIN_MFA_REQUIRED=true`).
- Register on `https://app.example.lk` and receive the verification email.

## Notes

- The database has one user on Render, so `DB_URL` and `DB_MIGRATION_URL`
  point at the same connection string. The two-role setup (P3-04) is kept
  locally only.
- `TRUSTED_PROXIES=*` makes Laravel use Render's forwarded HTTPS headers for
  URLs, secure cookies and rate-limit client IPs.
- Each service has a `buildFilter`, so a change in `apps/admin` does not
  redeploy the API, and so on.
- The API image is built with `serversideup/php:8.4-fpm-nginx`; its AUTORUN
  step caches config, routes and views on start.
