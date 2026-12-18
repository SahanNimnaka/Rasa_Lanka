# RasaLanka 2.0 — Production Deployment Readiness Report

Date: 2026-12-13; mobile and storage wording updated 2026-12-14
Scope: readiness review. Nothing was deployed, installed, migrated or committed. No Supabase or SnapDeploy connection was made. No Flutter or mobile build was run.

**Current target architecture:** Vercel (Hobby) for the React `apps/customer` and `apps/admin` web clients; **SnapDeploy Free** for the Laravel 13 API under **Option B (Free + Manual Wake-Up)**; **Supabase Free PostgreSQL** (Session Pooler, Singapore); **Supabase Storage** (S3-compatible private bucket; R2 remains the earlier planning wording); Brevo for email. A proposed **Flutter customer app** (`apps/mobile`) is the third frontend, distributed through Android/iOS, not Vercel.

**Verdict: not ready for production, and not intended to be.** Option B is approved for **FYP demonstration and staging**. The code base is healthy, but a free SnapDeploy container sleeps, has 100 shared container-hours per month, one US-East region, no persistent disk and no guaranteed wake without a browser visit. A reliable production deployment needs Option A (Always-On) or another host. The Flutter app is not implemented, has no token lifecycle or signed build, and is not part of this deployment. The deployment procedure is in [`SNAPDEPLOY_DEPLOYMENT_GUIDE.md`](SNAPDEPLOY_DEPLOYMENT_GUIDE.md).

## 1. Current blockers

| # | Blocker | Status |
|---|---|---|
| B1 | Hosting decision conflict with P3-02. | **Resolved.** P4-05 records SnapDeploy Free / Option B and replaces the Render API host; the database decisions P4-02 to P4-04 are unchanged. |
| B2 | No owned custom domain; cookie login needs one site. | **Resolved for the demo.** The Vercel rewrites make `/api` and `/sanctum` same-origin, so Sanctum cookies are first-party. Session-secret sharing, not a domain, is the remaining caveat (L5). |
| B3 | Uploads hard-coded to local disk. | **Fixed in code.** Configurable media disks and the S3 Flysystem package are in place; a bucket is still needed. |
| B4 | No SPA rewrites for Vercel. | **Fixed.** Both `vercel.json` files carry SPA rewrites, security headers and API forwarding. |
| B5 | Production infrastructure not provisioned. | **Open.** No SnapDeploy container, Supabase schema, bucket, Vercel project or Brevo sender exists; `api/docker/supabase-ca.crt` is missing. |
| B6 | Sleeping-container UX. | **Implemented in code, unverified live.** Both apps detect the 503, show a wake banner, open the SnapDeploy origin on an explicit click and retry once. The exact wake-page response has not been captured (B7). |
| B7 | Wake page, build, port and health-check behaviour unverified. | **Open.** Needs the first live deployment; see the guide's section 11. |
| B8 | The 17th migration (`pending_file_deletions`) is unapplied. | **Open.** Apply it manually with a verified backup (P4-04). |
| B9 | `api/docker/supabase-ca.crt` is absent. | **Open.** `verify-full` cannot work until the owner adds Supabase's official CA. |
| B10 | Flutter customer app is not implemented. | **Proposed only (P4-06).** No `apps/mobile/`, Flutter SDK check, dependency, build, test, or store release exists. Requires separate authorization. |
| B11 | Mobile auth/token lifecycle is not designed. | **Open.** Bearer issuance, expiry, rotation, revocation, logout, per-device handling, and secure Keystore/Keychain storage must be specified and tested before any mobile release. The browser CSRF flow does not apply. |

## 2. Fix status (carried into this change)

The earlier audit's code fixes remain in the working tree. The SnapDeploy change adds the deployment configuration and the Option B wake-up UX, without changing authentication or recipe behaviour.

| Area | Status | Change |
|---|---|---|
| Uploads on local disk (B3) | **Fixed in code** | `MEDIA_DISK` / `PRIVATE_MEDIA_DISK`, `App\Support\MediaStorage`, S3 Flysystem package. |
| Vercel SPA rewrites and headers (B4, M9) | **Fixed** | `vercel.json` in both apps, plus `/api` and `/sanctum` forwarding. |
| Expired customer photos (H3) | **Fixed in code** | `ingredient-images:prune`, hourly; runs only while the container is awake. |
| Proxy and HTTPS (H4) | **Fixed** | `TRUSTED_PROXIES=0.0.0.0/0,::/0` for the Vercel-rewrite chain; `config/trustedproxy.php`. |
| Localhost fallback (M1) | **Fixed** | The prebuild check fails the build without a valid `VITE_API_URL`. |
| PHP constraint (M2) | **Fixed** | `composer.json` requires PHP `^8.4`; the image uses PHP 8.5. |
| Synchronous email (M3) | **Partly fixed** | `MAIL_TIMEOUT=10`; no queue worker on Free, so mail stays in-request. |
| Customer photo privacy (M5) | **Fixed** | Private media disk; upload response URL is `null`. |
| Catalogue folder listing (M6) | **Fixed** | Listing cached and invalidated on change. |
| PWA description (L1) | **Fixed** | Manifest and meta description updated. |
| Node version (L3) | **Fixed** | `engines.node: 24.x` in both apps. |
| Laravel security advisories (N1) | **Fixed** | Laravel 13.46.0. |
| Customer photo upload (N2) | **Fixed** | Correct `mimes:` rule and tests. |
| Deploy host | **Changed** | SnapDeploy Free replaces Render; `render.yaml` removed; `deploy/snapdeploy.env.example` added. |
| Container sizing | **Changed** | Apache `MaxRequestWorkers 4`, `StartServers 2`, `MaxConnectionsPerChild 200`; PHP `memory_limit 192M`. |
| Wake-up UX | **Added** | Shared `apiWake` service and `ApiWakeBanner` in both web apps; 503 detection, explicit new tab, one explicit retry. |
| Flutter mobile app | **Proposed only** | P4-06 records the third frontend, parity, Bearer tokens, and Android/iOS distribution. No code, package, token endpoint, or build exists. Vercel does not host it. |

## 3. Still open

| ID | Item | Why it matters |
|---|---|---|
| H1 | `ADMIN_MFA_REQUIRED` | Must be `true` in the container; every admin must enrol. |
| H2 | `CUSTOMER_EMAIL_VERIFICATION_REQUIRED` | Set `true` only after Brevo delivery is confirmed (P3-08). |
| H5 | Recognition service | Not hosted; `RECOGNITION_ENABLED=false`. |
| M4 | Test seeder | Never run `db:seed` in production. |
| M7 | Database roles | **Resolved by P4-03**: `rasalanka_app` at runtime, `postgres` via `pgsql_migrator` for migrations. |
| M8 | Monorepo sub-directory | **Resolved**: SnapDeploy root directory is `api`. |
| L2 | Empty root lock file | Harmless with per-app root directories; still confusing. |
| L4 | Default API home page | `/` serves the Laravel welcome view; `/up` is the health check. |
| L5 | Shared session cookie | Signing into customer and admin in one browser replaces the other session. Acceptable, documented. |
| L6 | Deploys not gated on CI | SnapDeploy auto-deploys a push to `main`; CI and deploy are not linked, and each push spends deploy quota. |
| B6-B9 | Wake UX, live behaviour, migration, CA | See section 1. |

## 4. Required configuration

| Area | Change |
|---|---|
| Decision register | **Done:** P4-05 (API hosting and Option B). |
| Supabase | Session Pooler `5432`, `verify-full`, CA file, restricted runtime role, Data API lock-down (P4-02/P4-03). |
| API image | `api/Dockerfile`, `api/docker/*`; entrypoint never migrates. |
| Environment | `deploy/snapdeploy.env.example`, values entered in the dashboard. |
| Frontends | `vercel.json` host replacement, `VITE_API_URL`, `VITE_API_WAKE_URL`, build check (React web only). |
| Mobile | Separate authorization; Flutter project, API base URL/flavors, Bearer token lifecycle, Keystore/Keychain storage, Android/iOS signing and store release. Not configured. |
| Migrations | Manual, backed up, as `postgres` (P4-04). |
| Wake UX | Shipped for web; verify live and adjust detection if SnapDeploy's response differs. Mobile needs its own external-browser wake guidance. |

## 5. Missing infrastructure

1. A SnapDeploy account and one Free container built from `api/Dockerfile` (ARM64, port 8080, US East).
2. Supabase: schema, runtime role, Data API lock-down and CA certificate. The project exists; nothing has been created in it.
3. A Supabase Storage bucket (S3-compatible) and scoped credentials, or another S3-compatible provider.
4. Two Vercel projects for the React web clients (customer, admin), with the host placeholder replaced and the build variables set.
5. Brevo: SMTP credentials and a verified sender.
6. Manual database backups and one tested restore.
7. Mobile (proposed, not authorized): Flutter SDK/toolchain, Android/iOS signing identities, store accounts/listings, CI builds, and a reviewed Bearer-token design. None exists.

No domain purchase is required for the demonstration: the Vercel `*.vercel.app` addresses and the SnapDeploy container address work through the rewrite. A custom domain needs a paid SnapDeploy plan.

## 6. Vercel configuration (both React web frontends)

The Flutter app is **not** a Vercel project. It has no root directory, `vercel.json`, rewrite, or `VITE_*` variable. It is built and distributed through Android/iOS channels and points at the SnapDeploy API origin directly.

| Setting | Customer web | Admin web |
|---|---|---|
| Root directory | `apps/customer` | `apps/admin` |
| Framework preset | Vite | Vite |
| Install command | `npm ci` | `npm ci` |
| Build command | `npm run build` | `npm run build` |
| Output directory | `dist` | `dist` |
| Node.js | 24.x | 24.x |
| Domain | `<project>.vercel.app` | `<project>.vercel.app` |
| Build variables | `VITE_API_URL`, `VITE_API_WAKE_URL`, `VITE_RECOGNITION_ENABLED` | `VITE_API_URL`, `VITE_API_WAKE_URL` |

`vercel.json` forward rules (host replaced after the container exists):

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://SNAPDEPLOY_API_HOST.invalid/api/:path*" },
    { "source": "/sanctum/:path*", "destination": "https://SNAPDEPLOY_API_HOST.invalid/sanctum/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

The security headers (HSTS, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy) stay on `/(.*)`. The prebuild check fails a Vercel build while the placeholder remains, when `VITE_API_URL` is not this app's own origin, or when `VITE_API_WAKE_URL` differs from the forwarded origin.

## 7. Environment variables (names only)

**SnapDeploy — `api`** (full non-secret manifest: `deploy/snapdeploy.env.example`)

- **Application:** `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL`, `FRONTEND_URL`, `LOG_CHANNEL`, `LOG_LEVEL`
- **Proxy:** `TRUSTED_PROXIES`
- **Database:** `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSLMODE`, `DB_SSLROOTCERT`; `DB_MIGRATION_USERNAME` / `DB_MIGRATION_PASSWORD` only in the migration shell, never in SnapDeploy
- **Session, CORS and Sanctum:** `SESSION_DRIVER`, `SESSION_LIFETIME`, `SESSION_SECURE_COOKIE`, `SESSION_SAME_SITE`, `SESSION_HTTP_ONLY`, `CORS_ALLOWED_ORIGINS`, `SANCTUM_STATEFUL_DOMAINS` (`SESSION_DOMAIN` deliberately unset)
- **Cache and queue:** `CACHE_STORE`, `QUEUE_CONNECTION`, `RUN_SCHEDULER`
- **Storage:** `MEDIA_DISK`, `PRIVATE_MEDIA_DISK`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_USE_PATH_STYLE_ENDPOINT`
- **Mail (Brevo):** `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_REQUIRE_TLS`, `MAIL_TIMEOUT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`
- **Security switches:** `ADMIN_MFA_REQUIRED`, `CUSTOMER_EMAIL_VERIFICATION_REQUIRED`
- **Recognition:** `RECOGNITION_ENABLED`

**Vercel — customer web:** `VITE_API_URL`, `VITE_API_WAKE_URL`, `VITE_RECOGNITION_ENABLED`
**Vercel — admin web:** `VITE_API_URL`, `VITE_API_WAKE_URL`
**Flutter (proposed, not configured):** a non-secret API base URL/flavor (for example `API_BASE_URL`) plus signing/build configuration. Never embed database, SMTP, storage, admin, or token-signing secrets in the app bundle.

Secret values (`APP_KEY`, database, SMTP and storage credentials) go only into the platform secret stores, never into git or documents.

## 8. SnapDeploy container requirements

- **Build:** `api/Dockerfile`, root directory `api`, ARM64 (SnapDeploy builds it), port 8080. The entrypoint follows `$PORT` if the platform supplies another.
- **PHP:** 8.5 with `pdo_pgsql`, `mbstring`, `openssl`, `fileinfo`, `curl`.
- **Start-up:** `php artisan optimize` only; **no migrations**. The runtime role cannot change the schema.
- **Health:** the platform waits for the port to answer; check `/up` manually after deploy.
- **Scheduler:** in-container `schedule:work` as `www-data`, only while awake.
- **Memory:** 512 MB / 0.25 vCPU; four Apache workers, `memory_limit=192M`.
- **Logging:** stderr only; no persistent filesystem.
- **Deploy quota:** 5 per 12 hours (10 per day); a push to `main` auto-deploys.
- **Free-tier limits:** sleep after ~15 idle minutes; browser-only wake in 60–90 s; one US-East region; no custom domain or WebSockets.

## 9. Database and storage

**Database**
- Do not copy the local database. Production starts empty: run the pending migrations (17 at the time of this report), which create the schema, roles and permissions.
- Apply the backed-up, manual migration procedure in the guide (6.5), then import the 47 recipes from the tracked JSON.
- Verify that recipe, ingredient and category counts match local (47 published recipes) and that `migrate:status` shows nothing pending.
- `pending_file_deletions` is the 17th migration and has not been applied anywhere.

**Storage**
- There are no existing uploaded files to transfer. Recipe and catalogue photos shown in the customer app are bundled in `apps/customer/public/images` and served by Vercel.
- Admin-uploaded photos go to the Supabase Storage bucket (S3-compatible; R2 remains an earlier alternative). Customer photos go to the private location and are deleted after 24 h.
- The container filesystem is replaced on wake and redeploy; nothing may rely on it.

## 10. Ordered deployment procedure

1. **Supabase:** download the CA to `api/docker/supabase-ca.crt`, turn off the Data API, lock down `anon`/`authenticated`, create `rasalanka_app` (guide 6.2–6.4).
2. **Bucket and Brevo:** create the private bucket and credentials; verify a Brevo sender; create SMTP credentials.
3. **SnapDeploy:** create the Free container from `api/`, enter the environment from `deploy/snapdeploy.env.example`, deploy, and check `/up`. If a card is requested, stop.
4. **Database:** from your PC, take and verify a `pg_dump` backup, run migrations as `postgres`, apply grants, revoke the migrations table, then import recipes and create admins (guide 6.5).
5. **Vercel:** replace the host placeholder in both `vercel.json` files; set `VITE_API_URL` and `VITE_API_WAKE_URL` in both projects; deploy.
6. **Smoke test** over HTTPS: forwarding, CSRF cookie, register/login/logout, save/unsave, admin MFA and photo upload, deep links, email, scheduler.
7. **Sleep/wake test** (guide 9.1): wait for sleep, confirm the 503 banner, open the wake page once, retry once, confirm the original request succeeds and the session survives. Record the sleeping response's status, `Content-Type` and body.
8. **Harden:** switch `CUSTOMER_EMAIL_VERIFICATION_REQUIRED=true` once email is proven; keep `ADMIN_MFA_REQUIRED=true`; set up monitoring and a restore test.
9. **Recognition:** leave disabled unless a separately hosted service is reachable.
10. **Mobile (separate authorization only):** design and review the Bearer-token lifecycle, build the Flutter app with the release API base URL, run cross-platform acceptance, sign Android/iOS builds, and distribute through the approved stores. Do not add the app to Vercel or embed secrets in it.

## 11. Launch checklist

- [x] B1 Owner decision for the SnapDeploy API host and Option B (P4-05).
- [x] B2 First-party cookies through the Vercel rewrite (no owned domain needed for the demo).
- [x] B3 Object-storage uploads in code.
- [x] B4 Vercel SPA rewrites and API forwarding.
- [x] B6 Wake banner, explicit new tab and single retry in both apps.
- [ ] B5 Infrastructure: SnapDeploy container, Supabase schema, bucket, Vercel projects, Brevo sender.
- [ ] B7 Live verification of the wake page, build, port and health check.
- [ ] B8 Apply `pending_file_deletions` with a verified backup.
- [ ] B9 Commit Supabase's official CA certificate.
- [ ] H1/H2 Production security switches and verified email delivery.
- [ ] B10/B11 Mobile app, token lifecycle, secure storage, signed Android/iOS builds, and store release (separate authorization).
- [ ] L6 Deploy gating (or accept that every push consumes deploy quota).

H5 (recognition hosting) can stay deferred with recognition disabled. For reliable production availability, use Option A (Always-On) or another host rather than this free tier.

## 12. Verification (2026-12-13/14)

| Check | Result |
|---|---|
| API tests | **353 passed, 1637 assertions**, with `CORS_ALLOWED_ORIGINS` and `SANCTUM_STATEFUL_DOMAINS` including `localhost:5174`. Without that local override, two pre-existing CORS tests fail because `api/.env` lists only `localhost:5173`; the admin app uses 5174. No test skipped. |
| Customer tests | **55 files, 387 tests passed** (18 new: detection, banner, wake tab, retry, no-loop). |
| Admin tests | **7 files, 39 tests passed** (18 new, same coverage). |
| Customer lint/build | ESLint clean; `tsc -b && vite build` passed (chunk-size warning only). |
| Admin lint/build | ESLint 0 errors, 5 pre-existing warnings; build passed. |
| PHP formatting | Pint fails only on two unchanged files (`DatabaseMigrationRollbackTest`, `PublicRecipeCatalogueSearchTest`), as before this change. |
| Docker configuration | `DeploymentStartupTest` passes: the entrypoint never migrates, keeps the scheduler, and matches the manifest. Shell and `sed` expressions were checked by inspection; no image build was run. |
| Live SnapDeploy | **Not run.** No account, container or wake page exists. |
| Flutter/mobile | **Not run.** No Flutter SDK verification, project, package, build, test, signing, or store release was performed. |

**Local verification note:** set the admin origin in the local API environment (not committed) when running the API suite or the admin app locally:

```powershell
$env:CORS_ALLOWED_ORIGINS = "http://localhost:5173,http://localhost:5174"
$env:SANCTUM_STATEFUL_DOMAINS = "localhost:5173,localhost:5174"
```

## Appendix: original audit

The original 2026-12-13 audit (Laravel Cloud target, findings B1–B5, H1–H6, M1–M9, L1–L6) is preserved in this file at git revision `a71d022`. Its code findings were dispositioned above; its Laravel Cloud deployment sections are superseded by the SnapDeploy guide.
