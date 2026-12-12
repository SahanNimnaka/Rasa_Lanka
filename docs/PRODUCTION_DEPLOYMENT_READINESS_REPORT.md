# RasaLanka 2.0 — Production Deployment Readiness Report

Date: 2026-12-13
Scope: audit only. Nothing was deployed, installed, migrated, committed or changed in application code or databases.
Target architecture (as requested): Vercel for `apps/customer` and `apps/admin`; Laravel Cloud for `api`; managed PostgreSQL; object storage for images and videos; Brevo for email.

## 1. Summary

**Readiness: not ready for production.** The code base is healthy (tests, CI and builds pass, no secrets in git), but five blockers stop a working launch:

| # | Blocker | Why it stops launch |
|---|---|---|
| B1 | The requested hosting differs from the approved hosting decision (P3-02). | Governance: needs a recorded owner decision first. |
| B2 | No owned custom domain. | Cookie-based login cannot work between `*.vercel.app` and `*.laravel.cloud`. |
| B3 | Uploads are hard-coded to the local `public` disk, and the S3 driver package is not installed. | Uploaded photos would be lost on every Laravel Cloud deploy or restart. |
| B4 | No SPA rewrite rules for Vercel. | Deep links (password reset, email verification, recipe pages) return 404. |
| B5 | No production infrastructure exists yet (Laravel Cloud app, database, bucket, Vercel projects, Brevo sender domain). | Nothing to deploy to. |

Finding counts: **5 BLOCKER, 6 HIGH, 9 MEDIUM, 6 LOW.**

## 1a. Fix status (branch `fix/production-readiness`, 2026-12-13)

Code fixes approved by the owner after the audit, made on a branch and not yet committed. All checks pass: API 294/294 tests (with the default local origins), customer 354/354, admin 10/10; type check, lint and production build clean for both apps; `composer audit` clean.

| Finding | Status | Change |
|---|---|---|
| B3 Uploads on local disk | **Fixed in code** | New `MEDIA_DISK` / `PRIVATE_MEDIA_DISK` settings (`config/filesystems.php`) and `App\Support\MediaStorage`; all seven upload, serve and delete sites use them; `league/flysystem-aws-s3-v3` added. Production still needs a bucket (B5). |
| B4 Vercel SPA rewrites | **Fixed** | `apps/customer/vercel.json` and `apps/admin/vercel.json` (rewrites + security headers). |
| H3 Expired customer photos | **Fixed in code** | `php artisan ingredient-images:prune`, scheduled hourly. Production still needs the Laravel Cloud scheduler enabled. |
| H4 Proxy and HTTPS | **No change needed** | Laravel 13 trusts the proxy automatically when it detects Laravel Cloud (`laravel_cloud()` in `TrustProxies`). Still confirm media URLs are `https://` on staging. |
| M1 Localhost fallback | **Fixed** | `prebuild` check stops a Vercel build when `VITE_API_URL` is missing. |
| M2 PHP constraint | **Fixed** | `composer.json` now requires PHP `^8.4`. |
| M3 Synchronous email | **Partly fixed** | SMTP timeout now `MAIL_TIMEOUT` (default 10 s). Queuing mail is still optional. |
| M5 Customer photo privacy | **Fixed** | Customer photos go to the private media disk; the upload response `url` is now always `null` (OpenAPI updated); the app shows its own local preview. |
| M6 Folder listing per request | **Fixed** | Listing cached for 10 minutes and cleared on every upload or delete. |
| M9 Security headers | **Fixed** (CSP still to add) | HSTS, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy in `vercel.json`. |
| L1 PWA description | **Fixed** | Manifest and meta description updated. |
| L3 Node version | **Fixed** | `engines.node: 24.x` in both apps. |
| N1 (new, HIGH) Laravel 13.45.0 security advisories | **Fixed** | Six medium advisories (including X-Forwarded-Prefix URL injection into password-reset links behind proxies) fixed by updating to Laravel 13.46.0. |
| N2 (new, HIGH) Customer photo upload always failed | **Fixed** | `StoreIngredientImageRequest` called `Rule::mimes()`, which does not exist, so every upload returned 500. Now uses the `mimes:jpeg,jpg,png` rule; covered by new tests. |

Still open: B1, B2, B5 (owner decisions and infrastructure), H1, H2, H6 (production environment values), H5 (recognition hosting), M4, M7, M8, L2, L4, L5, L6.

Local note: in `D:\Rasa_Lanka\api\.env`, `CORS_ALLOWED_ORIGINS` and `SANCTUM_STATEFUL_DOMAINS` list only the customer origin, so two origin tests fail locally and the admin app on port 5174 cannot sign in against that API. Add `localhost:5174` there if the admin app is used locally.

## 2. Current state (facts)

| Item | Finding |
|---|---|
| Git | Branch `main` at `5b69194`, in sync with `origin/main`. Working tree clean apart from this report. |
| CI | `.github/workflows/ci.yml` runs on PHP 8.5 and Node 24. |
| Last test results | API 289/289, customer 354/354, admin 10/10, recognition service 9/9 (most recent local runs). |
| Laravel | 13.45.0 at audit time (13.46.0 on the fix branch), Sanctum 4.5.0. Local PHP 8.5.13. |
| PHP constraint | `composer.json` says `^8.3`, but the locked packages require **PHP ≥ 8.4.1** (`vendor/composer/platform_check.php`). |
| Frontends | React 19 + Vite, `BrowserRouter`, built with `tsc -b && vite build` into `dist/`. Customer app is a PWA (service worker). |
| Secrets in git | None. Only `.env.example` files are tracked; history search for Brevo keys, APP_KEY, DB and SMTP passwords found only empty placeholders. |
| Data | 47 recipes are loaded from the tracked file `api/database/data/recipe_catalogue_v1.json` via `php artisan recipes:import`. Roles and permissions are created by migrations. |
| Uploaded media to migrate | None. Local `storage/app/public` holds no recipe, catalogue or customer images; `recipe_media` has 0 rows. |
| Queues / scheduler | No queued jobs or notifications; `routes/console.php` schedules nothing. |

## 3. Findings

### BLOCKER

**B1 — Hosting decision conflict.**
The decision register records P3-02 (approved 2026-12-09): Cloudflare Pages for both frontends, Render (Singapore) for Laravel and PostgreSQL, Cloudflare R2 for images and Cloudflare Stream for video. The requested Vercel + Laravel Cloud topology replaces it.
*Fix:* record a new owner decision superseding P3-02, including region and budget (still-open gates from P1-12). Cloudflare R2 can still be used as the object store, since it is S3-compatible.

**B2 — Custom domain required for login.**
Both apps sign in with Sanctum cookie sessions (`withCredentials` + `withXSRFToken`, `SESSION_SAME_SITE=lax`). Browsers only send these cookies when the frontend and API are the *same site*. `vercel.app` and `laravel.cloud` are different sites (and both are on the Public Suffix List), so login, CSRF and every authenticated call would fail.
*Fix:* use one owned root domain, as P3-05 already recommends: `app.<domain>` → Vercel customer, `admin.<domain>` → Vercel admin, `api.<domain>` → Laravel Cloud. Then set `SESSION_DOMAIN=.<domain>`, `SANCTUM_STATEFUL_DOMAINS=app.<domain>,admin.<domain>` and `CORS_ALLOWED_ORIGINS=https://app.<domain>,https://admin.<domain>`.

**B3 — Uploads are stored on the local disk.**
Seven places hard-code `Storage::disk('public')`:
- `RecipeMediaController` (store and delete)
- `RecipeController::destroy`
- `MediaFileController`
- `Support/CatalogImages` (store, list, delete)
- `Customer/IngredientImageController` (store and delete)

On Laravel Cloud the app's filesystem is not persistent or shared between instances, so these files vanish on redeploy or scaling. `FILESYSTEM_DISK` does not help, because the code names the disk explicitly. In addition, `league/flysystem-aws-s3-v3` is not installed, so the `s3` disk cannot be used at all.
*Fix (code change, needs approval):*
- Add the S3 Flysystem package.
- Introduce a configurable media disk (e.g. `MEDIA_DISK`) and use it in those seven places.
- Attach a Laravel Cloud object-storage bucket, or Cloudflare R2.

**B4 — Missing SPA rewrites on Vercel.**
Neither app has a `vercel.json`. With `BrowserRouter`, opening or refreshing any non-root URL returns Vercel's 404. That includes the emailed links `/reset-password?...` and `/verify-email/{id}/{hash}?...` built by `App\Support\FrontendUrl`.
*Fix:* add a rewrite to `index.html` in each app (section 6).

**B5 — Production infrastructure not provisioned.**
None of the following exist yet:
- Laravel Cloud application and environment
- managed PostgreSQL
- object-storage bucket
- two Vercel projects
- DNS records
- a Brevo account with an authenticated sender domain (SPF, DKIM, DMARC)

See section 5.

### HIGH

**H1 — Admin MFA is off by default.**
`ADMIN_MFA_REQUIRED` defaults to `false` (`config/security.php`), but P1-09 and P3-07 require MFA for every admin. Production must set it to `true`, and each admin must enrol after `php artisan admin:create`.

**H2 — Customer email verification is off by default.**
`CUSTOMER_EMAIL_VERIFICATION_REQUIRED` defaults to `false`, but P3-08 requires verification. Set it to `true` once Brevo delivery is proven.

**H3 — Expired customer photos are never deleted.**
`IngredientImageController` sets `expires_at = now + 24h`, and P3-11 commits to deletion after 24 hours, but no command or scheduled task deletes them.
*Fix:* add a cleanup command, schedule it in `routes/console.php`, and enable the Laravel Cloud scheduler.

**H4 — Proxy and HTTPS handling unverified.**
The app does not configure trusted proxies. Behind Laravel Cloud's load balancer this affects three things:
- the absolute media URLs built with `url('/api/v1/media/...')` (risk of `http://` links, which browsers block as mixed content);
- client IPs used by the login and recognition rate limiters;
- secure-cookie detection.

*Fix:* confirm Laravel Cloud's automatic proxy configuration on a staging environment. If it does not apply, add `$middleware->trustProxies(...)` in `bootstrap/app.php`.

**H5 — Ingredient recognition cannot be hosted on either platform.**
The FastAPI/YOLO service (`services/recognition`, PyTorch) runs on neither Vercel nor Laravel Cloud, and its model weights are git-ignored.
*Fix:* either launch with `RECOGNITION_ENABLED=false` and `VITE_RECOGNITION_ENABLED=false`, or host the service separately (a container host or VM), copy the weights there and set `RECOGNITION_SERVICE_URL` and `RECOGNITION_API_KEY`.

**H6 — Development defaults in the API environment template.**
`api/.env.example` uses `APP_DEBUG=true`, `LOG_LEVEL=debug`, `SESSION_SECURE_COOKIE=false`, `SESSION_DOMAIN=null` and `MAIL_MAILER=log`. Production must use:
- `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning` (or `error`)
- `SESSION_SECURE_COOKIE=true`
- `SESSION_DOMAIN` set as in B2
- `MAIL_MAILER=brevo`
- a newly generated `APP_KEY`

### MEDIUM

**M1 — Silent localhost fallback.**
`apps/customer/src/services/api.ts` and `apps/admin/src/services/api.ts` fall back to `http://localhost:8000` when `VITE_API_URL` is missing, so a misconfigured Vercel build deploys "successfully" but cannot reach the API.
*Fix:* fail the production build when the variable is unset, and always set it in Vercel.

**M2 — PHP version mismatch.**
`composer.json` allows PHP 8.3, but the lock file needs at least 8.4.1. Select PHP 8.4 or 8.5 in Laravel Cloud (confirm 8.5 is offered there; CI uses 8.5), and align `composer.json` to `^8.4`.

**M3 — Email is sent inside the web request.**
Verification and reset emails are sent synchronously over SMTP, and the Brevo mailer has `timeout => null`. Slow SMTP will delay or time out register and reset requests.
*Fix:* set a timeout. Optionally make the notifications queued and run a Laravel Cloud queue worker (`QUEUE_CONNECTION=database` already exists).

**M4 — Test seeder must not run in production.**
`DatabaseSeeder` creates `test@example.com` with the factory password. Never run `db:seed` against production; create admins with `php artisan admin:create`.

**M5 — Customer photo privacy on object storage.**
Customer ingredient photos share the `public` disk with catalogue images, and the upload response returns a `/storage/...` URL. That URL only works with `storage:link`, which is not used. On object storage these photos must go to a **private** bucket or prefix, never a public one (P3-11).

**M6 — Catalogue image lookup lists a whole folder per request.**
`CatalogImages::pathFor` lists the entire `catalog-images/{type}` folder once per request. On S3 or R2 that is a paid, slow LIST call on most catalogue responses.
*Fix:* store the image path in the database or a cache.

**M7 — Database role separation.**
Locally the app uses `rasalanka_app` (no DDL) and migrations use `rasalanka_migrator` (`pgsql_migrator` connection, `DB_MIGRATION_*`). Managed databases usually provide one owner user. Decide whether to recreate the two-role model in production or migrate with the provided user; the Laravel Cloud deploy command must use the matching connection.

**M8 — Monorepo layout on Laravel Cloud.**
The Laravel app lives in `api/`, not at the repository root. Confirm Laravel Cloud supports a sub-directory application. If it does not, use a deploy-only mirror repository or a build step; do not restructure the repo without approval.

**M9 — No security headers on the frontends.**
Neither frontend sets security headers. Add `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`/`frame-ancestors` and a Content Security Policy that allows the API origin, via `vercel.json`.

### LOW

**L1 — Outdated PWA description.** The customer manifest says "Ingredient recognition is a frontend demonstration with no AI model connected", which is no longer accurate.

**L2 — Empty root lock file.** An empty root `package-lock.json` exists without a root `package.json`. Harmless when Vercel root directories are set to the app folders, but confusing.

**L3 — Node version not pinned.** No `engines.node` in either app. Set Node 24 in Vercel to match CI.

**L4 — Default API home page.** `GET /` on the API serves the default Laravel welcome view. Consider returning a minimal response; `/up` is the health check.

**L5 — Shared session cookie.** Both apps share one API session cookie, so signing in to the admin and customer apps in the same browser replaces one session with the other. Acceptable, but document it.

**L6 — Deploys not gated on CI.** Configure Vercel and Laravel Cloud to deploy from `main` only after CI passes, or deploy manually.

## 4. Required configuration changes

| Area | Change | Findings |
|---|---|---|
| Decision register | New decision superseding P3-02 (hosting); confirm domains (P1-07/P3-05), region and budget (P1-12). | B1, B2 |
| API code (needs approval) | Configurable media disk and S3 Flysystem package; expired-photo cleanup command and schedule; trusted proxies if needed; private disk for customer photos; cached catalogue image paths; mail timeout. | B3, H3, H4, M3, M5, M6 |
| Frontends | `vercel.json` per app (rewrites, headers); fail the build without `VITE_API_URL`; correct the PWA description. | B4, M1, M9, L1 |
| `composer.json` | PHP constraint `^8.4`. | M2 |
| Environment | Production values as listed in section 7. | H1, H2, H6 |

## 5. Missing production infrastructure

1. An owned domain with DNS control, and subdomains `app.`, `admin.`, `api.`.
2. Laravel Cloud: organisation, application (`api/` directory), production environment, custom domain `api.<domain>` with TLS.
3. Managed PostgreSQL (Laravel Cloud Serverless Postgres, or external), in the chosen region, with automated backups or PITR (P3-15: RPO 24 h, RTO 4 h).
4. Object storage: a Laravel Cloud bucket or Cloudflare R2. Use a public-read prefix for catalogue and recipe photos (or keep streaming them via `/api/v1/media`), and a private prefix for customer photos.
5. Two Vercel projects (customer, admin), each with its custom domain.
6. Brevo: account, SMTP credentials, sender domain authenticated (SPF, DKIM, DMARC), and a sender address on the domain.
7. Laravel Cloud scheduler (for H3) and, optionally, a queue worker (M3).
8. Optional: a host for the recognition service (H5).
9. Error monitoring and uptime checks (`/up`).

## 6. Vercel configuration (both frontends)

| Setting | Customer | Admin |
|---|---|---|
| Root directory | `apps/customer` | `apps/admin` |
| Framework preset | Vite | Vite |
| Install command | `npm ci` | `npm ci` |
| Build command | `npm run build` | `npm run build` |
| Output directory | `dist` | `dist` |
| Node.js | 24.x | 24.x |
| Domain | `app.<domain>` | `admin.<domain>` |
| Env vars (build time) | `VITE_API_URL`, `VITE_RECOGNITION_ENABLED` | `VITE_API_URL` |

Proposed `vercel.json` (one per app; not created during this audit). Vercel serves real files before rewrites, so assets and `/images/*` are unaffected:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "X-Frame-Options", "value": "DENY" }
      ]
    },
    {
      "source": "/sw.js",
      "headers": [{ "key": "Cache-Control", "value": "no-cache" }]
    }
  ]
}
```

The `/sw.js` rule is for the customer app only (the PWA service worker must not be cached). Add a Content Security Policy after testing, with `connect-src` and `img-src` including `https://api.<domain>`.

## 7. Required environment variables (names only)

**Laravel Cloud — `api`**

- **Application:** `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL`, `FRONTEND_URL`, `APP_LOCALE`, `APP_FALLBACK_LOCALE`, `BCRYPT_ROUNDS`
- **Logging:** `LOG_CHANNEL`, `LOG_STACK`, `LOG_LEVEL`
- **Database:** `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`; `DB_MIGRATION_USERNAME`, `DB_MIGRATION_PASSWORD` if the two-role model is kept (M7)
- **Session, CORS and Sanctum:** `SESSION_DRIVER`, `SESSION_LIFETIME`, `SESSION_DOMAIN`, `SESSION_SECURE_COOKIE`, `SESSION_SAME_SITE`, `SESSION_HTTP_ONLY`, `SESSION_ENCRYPT`, `CORS_ALLOWED_ORIGINS`, `SANCTUM_STATEFUL_DOMAINS`
- **Cache and queue:** `CACHE_STORE`, `QUEUE_CONNECTION`
- **Storage:** `FILESYSTEM_DISK`, `MEDIA_DISK`, `PRIVATE_MEDIA_DISK`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_URL`, `AWS_ENDPOINT`, `AWS_USE_PATH_STYLE_ENDPOINT`
- **Mail (Brevo):** `MAIL_MAILER`, `MAIL_TIMEOUT`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_ENCRYPTION`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`, `MAIL_EHLO_DOMAIN`
- **Security switches:** `ADMIN_MFA_REQUIRED`, `CUSTOMER_EMAIL_VERIFICATION_REQUIRED`
- **Recognition:** `RECOGNITION_ENABLED`, `RECOGNITION_SERVICE_URL`, `RECOGNITION_API_KEY`, `RECOGNITION_TIMEOUT`, `RECOGNITION_MAX_UPLOAD_KB`

**Vercel — customer:** `VITE_API_URL`, `VITE_RECOGNITION_ENABLED`
**Vercel — admin:** `VITE_API_URL`

Secret values (`APP_KEY`, database, SMTP, storage and recognition keys) go only into the platform secret stores, never into git or documents.

## 8. Laravel Cloud deployment requirements

- **Application path:** `api/` (verify sub-directory support, M8).
- **PHP:** 8.4 or 8.5 (M2). Required extensions: `pdo_pgsql`, `mbstring`, `openssl`, `fileinfo`, `curl`.
- **Build commands:** `composer install --no-dev --optimize-autoloader --no-interaction`, then `php artisan config:cache`, `php artisan route:cache`, `php artisan event:cache`. Config caching is safe: `env()` is only called inside `config/`.
- **Deploy command:** `php artisan migrate --force`, using the connection that owns the schema (M7).
- **Health check:** `/up`.
- **Scheduler:** enabled once H3 is implemented. **Queue worker:** only if M3 is adopted.
- **Session, cache and queue drivers:** `database` works with the migrations' `sessions`, `cache` and `jobs` tables; Redis/KV is optional.
- **PHP upload limits:** `upload_max_filesize` and `post_max_size` of at least 8 MB (customer photos ≤ 5 MB; recognition ≤ 8 MB). Videos are external URLs only, so no large uploads.
- **One-time commands after the first deploy:** `php artisan recipes:import --dry-run`, then `php artisan recipes:import --publish`; `php artisan admin:create` for each admin, followed by MFA enrolment.

## 9. Database and storage migration requirements

**Database**
- Do not copy the local database. Production starts empty: run the 16 migrations, which create the schema, roles and permissions.
- Then import the 47 recipes from the tracked JSON. Customer accounts are not migrated.
- Verify after import: recipe, ingredient and category counts match local (47 published recipes), and `php artisan migrate:status` shows nothing pending.

**Storage**
- There are no existing uploaded files to transfer. Recipe and ingredient photos shown in the customer app are bundled in `apps/customer/public/images` and served by Vercel.
- After B3, admin-uploaded catalogue and recipe photos go to the bucket. Customer photos go to a private location (M5) and are deleted after 24 h (H3).

## 10. Ordered deployment procedure

1. Record the owner decision replacing P3-02 and confirm the domain (B1, B2).
2. Implement and test the code changes in section 4 on a branch; get CI green; merge (B3, B4, H3, H4, M1, M2, M3, M5, M6, M9).
3. Buy or confirm the domain; set up DNS.
4. Brevo: authenticate the sender domain (SPF, DKIM, DMARC); create SMTP credentials.
5. Laravel Cloud: create the application from `api/`, PostgreSQL and the bucket; set PHP 8.4/8.5; enter environment variables (section 7) with `ADMIN_MFA_REQUIRED=true`. Keep `CUSTOMER_EMAIL_VERIFICATION_REQUIRED=false` until step 9 succeeds.
6. Deploy the API: build, migrate, then check `/up` and `GET /api/v1/recipes` (empty).
7. Import recipes (`recipes:import --dry-run`, then `--publish`) and create admin accounts with `admin:create`.
8. Vercel: create both projects with the root directories, environment variables and domains from section 6; deploy.
9. Smoke test over HTTPS:
   - customer registration, login and logout;
   - password-reset email from Brevo, with the link opening on `app.<domain>`;
   - verification email;
   - admin login with MFA enrolment;
   - admin photo upload, confirming the photo survives a redeploy;
   - recipe pages via deep link and refresh;
   - PWA install.
10. Switch `CUSTOMER_EMAIL_VERIFICATION_REQUIRED=true`, enable the scheduler, set up monitoring and backups, and verify one restore (P3-15).
11. Enable recognition only once a separately hosted service is reachable (H5).

## 11. Blockers preventing launch (checklist)

- [ ] B1 Owner decision replacing P3-02 (hosting topology).
- [ ] B2 Owned domain, with `app.`, `admin.` and `api.` on the same site.
- [ ] B3 Persistent object storage for uploads (code change and package).
- [ ] B4 Vercel SPA rewrites for both apps.
- [ ] B5 Production infrastructure provisioned (Laravel Cloud, PostgreSQL, bucket, Vercel, Brevo domain).

HIGH items H1–H6 should be closed before public launch. H5 can instead be deferred by launching with recognition disabled.
