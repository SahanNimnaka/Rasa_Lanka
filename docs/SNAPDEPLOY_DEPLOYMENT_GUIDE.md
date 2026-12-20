# RasaLanka API on SnapDeploy Free (Option B) — Deployment Guide

Date: 2026-12-13; mobile note added 2026-12-14
Status: files prepared, **not deployed**. No SnapDeploy container exists yet, so build, health-check and wake-up behaviour have not been observed live. A Supabase project exists (Singapore); nothing has been created in it yet, and nothing has been created in SnapDeploy, Cloudflare, Brevo or Vercel. The Flutter customer app is proposed under P4-06 and does not exist.

This guide deploys `api/` (Laravel 13, PHP 8.5) as a **SnapDeploy Free** container using Docker. The two React **web** apps stay on Vercel. The proposed Flutter customer app is not hosted on Vercel; it is distributed through Android and iOS channels and calls the API directly. It replaces the Render guide and records decision **P4-05**: the API host is SnapDeploy Free with **Option B — Free + Manual Wake-Up**, for FYP demonstration and staging only.

Superseded history stays in `docs/project-management/DECISION_REGISTER.md`: P3-02 selected Render Singapore for Laravel; P4-02 moved PostgreSQL to Supabase; P4-05 replaces only the Render **API host** with SnapDeploy. The database (P4-02, P4-03, P4-04) is unchanged.

## 1. Files

| File | Purpose |
|---|---|
| `deploy/snapdeploy.env.example` | Non-secret manifest of every environment variable. Names and public values are committed; passwords, keys and hosts are placeholders entered in the SnapDeploy dashboard. |
| `api/Dockerfile` | PHP 8.5 + Apache image, built by SnapDeploy for ARM64. Installs `pdo_pgsql`, the production `php.ini` and Composer dependencies without dev packages. |
| `api/docker/entrypoint.sh` | Builds Laravel's caches at start-up (environment variables only exist at run time), keeps Apache's listener on `$PORT`, starts the in-container scheduler. Never runs migrations. |
| `api/docker/apache-site.conf` | Listens on `$PORT`, serves `public/`, routes everything else to `index.php`, logs to stdout/stderr. |
| `api/docker/apache-rasalanka.conf` | Server-wide Apache settings, sized for 512 MB / 0.25 vCPU. |
| `api/docker/php-production.ini` | Production PHP limits: `memory_limit=192M`, errors to stderr. |
| `api/.dockerignore` | Keeps `.env`, `vendor`, tests, logs and local uploads out of the image. |
| `api/config/trustedproxy.php` | `TRUSTED_PROXIES` setting, so Laravel sees HTTPS and the visitor's IP behind SnapDeploy's proxy. |
| `apps/*/vercel.json` | Forwards `/api/*` and `/sanctum/*` to the SnapDeploy host, then serves the SPA. |
| `apps/*/scripts/check-production-env.mjs` | Fails a Vercel build while the host placeholder, `VITE_API_URL` or `VITE_API_WAKE_URL` is wrong. |
| `apps/*/src/services/apiWake.ts` | Option B detection, banner state and the single explicit retry. |
| `apps/*/src/components/ApiWakeBanner.tsx` | The wake-up banner and its two buttons. |

There is no blueprint file. SnapDeploy reads its settings from the dashboard, so `render.yaml` was removed.

## 2. Topology

```
Web browser ── https://<customer>.vercel.app ──(rewrite /api/*, /sanctum/*)──┐
   │                                                                         │
   └─ https://<admin>.vercel.app ────────(rewrite /api/*, /sanctum/*)────────┤
                                                                             ▼
                                                 https://<api>.containers.snapdeploy.app
                                                      Laravel + Apache (512 MB, ARM64)
                                                             │            │
                                        Supabase Free PostgreSQL      Supabase Storage
                                        (Session Pooler, Singapore)   (S3-compatible private bucket)

Flutter customer app (Android/iOS, proposed) ── direct HTTPS /api/v1 ───────┘
                                                 Authorization: Bearer <token>
```

**Why the Vercel rewrite is needed.** Both React apps log in with Sanctum cookies and a CSRF cookie that the app's JavaScript must read. The Vercel address and the SnapDeploy address are different sites, so without a shared domain the browser never sends the session cookie and the app cannot read the CSRF cookie: login fails. With the rewrite, the browser only talks to the Vercel address, so the cookies are first-party. Each app also gets its own session.

**The Flutter app has no rewrite.** It calls the SnapDeploy origin directly with its own release base URL and `Authorization: Bearer <token>`. It does not use browser cookies, the CSRF bootstrap, or `SANCTUM_STATEFUL_DOMAINS`; adding a Vercel rewrite for mobile would be an architectural error. The mobile base URL is a build/flavor setting, not a Vercel variable.

**Why Option B.** SnapDeploy Free sleeps after about 15 idle minutes. A sleeping container answers requests with an HTTP 503 wake page, and **only a real browser visit to the container origin wakes it** — scripts, cron jobs, CI, webhooks and server-to-server fetches do not. A Vercel rewrite is a server-side fetch, so it cannot wake the container either. Option B therefore keeps the sleeping container and adds an explicit wake-up step in both React apps (section 5). Option A (Always-On, about USD 12/month) and Option C (token-authenticated API without cookies) were rejected by the owner. Because mobile API calls are server-to-server fetches from the app's perspective, the Flutter app cannot wake the container; it must show the sleeping state and open the wake-up page in an external browser, then retry explicitly. This is a deployment limitation of Option B, not a new product feature.

**Alternative (needs a paid plan).** A custom domain such as `api.<domain>` with a paid SnapDeploy plan (and `SESSION_DOMAIN=.<domain>`) would remove the rewrite. SnapDeploy Free does not support custom domains.

## 3. SnapDeploy Free plan facts

Checked 2026-12-13 from SnapDeploy's published documentation; re-check before provisioning because free plans change.

| Fact | Value |
|---|---|
| Container | 512 MB RAM, 0.25 vCPU, ARM64 build |
| Runtime allowance | 100 container-hours per month, shared across up to 4 containers |
| Idle sleep | after about 15 minutes without traffic |
| Wake-up | about 60–90 seconds; a sleeping container answers 503 with a wake page; only a browser visit wakes it |
| Region | one AWS region, `us-east-1` (US East) |
| Persistent disk | none; the filesystem is replaced when the container wakes or is redeployed |
| Cron jobs / background workers | none on Free |
| Custom domains / WebSockets | not on Free |
| Deploys | 5 per 12 hours (10 per day) |
| Database / storage | not included; Supabase and an S3-compatible bucket are used |
| Health check | the platform waits until the container answers on its port; there is no configurable health-check path |
| Outbound TCP | `5432` (Supabase) and `2525`/`587` (Brevo) are allowed |

**100 hours** is roughly 3.3 hours per day if it is the only container. The container only consumes hours while awake; a demonstration session plus closing the tab is well within it. The four-container allowance is shared, so do not create test containers casually.

## 4. Container settings and environment

### 4.1 Dashboard settings

| Setting | Value |
|---|---|
| Repository / branch | this repository, `main` |
| Root directory | `api` |
| Dockerfile | `Dockerfile` (inside that root) |
| Container port | `8080` (the image defaults to this and `EXPOSE`s it; the entrypoint follows `$PORT` if SnapDeploy supplies another) |
| Plan | **Free** |
| Region | US East (`us-east-1`, the only free region) |
| Persistent disk | none |
| Start command | the image's entrypoint; no override |

**Automatic deploys.** Linking the repository makes a push to `main` deploy automatically. Every push therefore consumes one of the 5 deploys per 12 hours. Push deliberately; a failed build counts too.

### 4.2 Environment variables

`deploy/snapdeploy.env.example` is the complete manifest. Values in `<angle brackets>` are entered in the SnapDeploy dashboard and **never committed**.

| Variable | Value |
|---|---|
| `APP_KEY` | *you*: run `php artisan key:generate --show` locally (starts with `base64:`). SnapDeploy's "generate value" is **not** valid for Laravel. |
| `APP_URL` | *you*: the SnapDeploy container origin, e.g. `https://rasalanka-api-xxxx.containers.snapdeploy.app` |
| `FRONTEND_URL` | *you*: customer app URL, e.g. `https://<customer>.vercel.app` (password-reset and verification links) |
| `DB_HOST` | *you*: Supabase Session Pooler host, `aws-<N>-ap-southeast-1.pooler.supabase.com` (section 6) |
| `DB_USERNAME` | *you*: `rasalanka_app.<project-ref>`: the restricted runtime role, **never** `postgres` |
| `DB_PASSWORD` | *you*: the `rasalanka_app` password |
| `CORS_ALLOWED_ORIGINS` | *you*: `https://<customer>.vercel.app,https://<admin>.vercel.app` |
| `SANCTUM_STATEFUL_DOMAINS` | *you*: `<customer>.vercel.app,<admin>.vercel.app` (no `https://`) |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | *you*: bucket API credentials |
| `AWS_BUCKET` | *you*: bucket name |
| `AWS_DEFAULT_REGION` | *you*: the region shown for the S3-compatible bucket (the Supabase Storage dashboard value; `auto` applies only to R2) |
| `AWS_ENDPOINT` | *you*: the S3-compatible endpoint for the bucket (Supabase Storage dashboard value; for R2, e.g. `https://<account-id>.r2.cloudflarestorage.com`) |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | *you*: Brevo SMTP login and SMTP key (not the API key) |
| `MAIL_FROM_ADDRESS` | *you*: a sender verified in Brevo |

Preset values (all in `deploy/snapdeploy.env.example`):

- `APP_ENV=production`, `APP_DEBUG=false`, `LOG_CHANNEL=stderr`, `LOG_LEVEL=warning`
- `TRUSTED_PROXIES=0.0.0.0/0,::/0`
- `DB_CONNECTION=pgsql`, `DB_PORT=5432`, `DB_DATABASE=postgres`, `DB_SSLMODE=verify-full`, `DB_SSLROOTCERT=/var/www/html/docker/supabase-ca.crt`
- `SESSION_DRIVER=database`, `SESSION_LIFETIME=30`, `SESSION_SECURE_COOKIE=true`, `SESSION_SAME_SITE=lax`, `SESSION_HTTP_ONLY=true`
- `CACHE_STORE=database`, `QUEUE_CONNECTION=sync`, `RUN_SCHEDULER=true` (start-up never runs migrations; see 6.5)
- `MEDIA_DISK=s3`, `PRIVATE_MEDIA_DISK=s3`, `AWS_USE_PATH_STYLE_ENDPOINT=true`
- `MAIL_MAILER=brevo`, `MAIL_HOST=smtp-relay.brevo.com`, `MAIL_PORT=2525`, `MAIL_REQUIRE_TLS=true`, `MAIL_TIMEOUT=10`, `MAIL_FROM_NAME=RasaLanka`
- `ADMIN_MFA_REQUIRED=true`, `CUSTOMER_EMAIL_VERIFICATION_REQUIRED=false` (switch to `true` once Brevo delivery is confirmed, P3-08)
- `RECOGNITION_ENABLED=false` (the recognition service is not deployed)

`SESSION_DOMAIN` is deliberately **not** set: with the Vercel rewrite, cookies must belong to each Vercel address.

**Flutter build configuration (proposed; not a SnapDeploy variable).** The app needs its own non-secret build/flavor setting for the API origin, for example `API_BASE_URL=https://<api>.containers.snapdeploy.app` for release and a local/LAN address for development. It does not use `VITE_*`, `SANCTUM_STATEFUL_DOMAINS`, or the Vercel rewrite. Never embed database, SMTP, storage, or admin secrets in the Flutter bundle; a mobile binary can be inspected. Token storage and lifecycle are described in `docs/api/API_DESIGN.md` and `docs/security/SECURITY_REQUIREMENTS.md`.

**Memory sizing.** Four Apache pre-fork workers at `memory_limit=192M` fit inside 512 MB with room for Apache and the scheduler. Do not raise `MaxRequestWorkers` without re-checking memory; 0.25 vCPU also means requests queue quickly, so this is a demonstration server, not a throughput target.

**Email port.** SnapDeploy allows outbound SMTP, including 587, but `MAIL_PORT=2525` keeps the single configuration whose STARTTLS behaviour was already checked. On 2525 the connection starts in plain text and is upgraded with STARTTLS; `MAIL_REQUIRE_TLS=true` makes Laravel refuse to send (and log an error) if the upgrade is not offered, so the SMTP key is never sent unencrypted. `MAIL_ENCRYPTION` is not used: Laravel ignores it. Do not set `MAIL_SCHEME`; leave it empty so port 2525 uses STARTTLS.

## 5. Vercel settings and the wake-up flow (Option B)

### 5.1 Build-time variables

- `VITE_API_URL` = **the app's own Vercel address**, origin only, e.g. `https://<customer>.vercel.app` (customer) and `https://<admin>.vercel.app` (admin). Requests then go to `/api/v1/…` on the same site and Vercel forwards them.
- `VITE_API_WAKE_URL` = **the SnapDeploy container origin**, e.g. `https://rasalanka-api-xxxx.containers.snapdeploy.app`. It must equal the origin the rewrite forwards to. The wake-up button opens exactly this address.
- `VITE_RECOGNITION_ENABLED=false` (customer).

The build check `scripts/check-production-env.mjs` stops a Vercel build when:

- `VITE_API_URL` is missing, not `https`, has a path, or points at the API directly (`*.onrender.com` or `*.containers.snapdeploy.app`) instead of the app's own origin;
- `vercel.json` still forwards to the placeholder host;
- `VITE_API_WAKE_URL` is missing, not `https`, has a path, or differs from the origin the rewrite forwards to.

Local builds are not checked; only `VERCEL=1` builds fail.

### 5.2 Forwarding rules

`vercel.json` cannot read environment variables, so the API host is a literal. Both files currently contain the reserved placeholder `SNAPDEPLOY_API_HOST.invalid` (a `.invalid` name can never resolve, so nothing is sent anywhere by mistake):

```json
"rewrites": [
  { "source": "/api/:path*", "destination": "https://SNAPDEPLOY_API_HOST.invalid/api/:path*" },
  { "source": "/sanctum/:path*", "destination": "https://SNAPDEPLOY_API_HOST.invalid/sanctum/:path*" },
  { "source": "/(.*)", "destination": "/index.html" }
],
```

Once the container exists:

1. Copy its host from the SnapDeploy dashboard (the part after `https://`; use the exact value shown).
2. In **both** `apps/customer/vercel.json` and `apps/admin/vercel.json`, replace `SNAPDEPLOY_API_HOST.invalid` (twice per file) with that host. Change nothing else: the order (API rules first, catch-all last) and the security headers must stay.
3. Set `VITE_API_URL` and `VITE_API_WAKE_URL` in both Vercel projects (Production environment only).
4. Run `npm test` in each app: the `vercel-config` tests check the rule order and the build check.
5. Commit, push and redeploy both Vercel projects.

Vercel applies rewrites in order, and only when no built file matches, so `/api/...` and `/sanctum/...` always reach the API and every other path gets `index.html`. Vercel adds `X-Forwarded-For` and honours the API's `Cache-Control`. A rewrite is a proxy, so the method, body, `Cookie` and `Set-Cookie` headers are expected to pass through unchanged; the smoke test must confirm it. Vercel's external rewrite timeout is 120 seconds, enough for a 60–90 second wake, **but the rewrite itself still cannot trigger the wake**.

**Preview deployments.** Every Vercel build, Preview included, runs the same check and the same `vercel.json`, so a Preview build would forward to the **production** API. Its address also changes with every deployment and is not in `SANCTUM_STATEFUL_DOMAINS`, so sign-in cannot work there.

- **Recommended:** set the three variables for the **Production** environment only. Preview builds then stop at the check, which is intended. To avoid failed builds, turn off Preview deployments for both projects (Project → Settings → Git → Ignored Build Step, "Only build production").
- **If you want previews of the public pages:** in Preview set `VITE_API_URL` to the branch's stable alias (`https://<project>-git-<branch>-<team>.vercel.app`). Browsing works against production data; signing in does not. Do **not** add preview hosts to `SANCTUM_STATEFUL_DOMAINS` or `CORS_ALLOWED_ORIGINS`.

### 5.3 What the person sees

1. Any request that meets the sleeping container fails with HTTP 503. Both apps detect it and show a banner: "The RasaLanka API is waking up", with **Open wake-up page** and **Retry**.
2. **Open wake-up page** opens `VITE_API_WAKE_URL` as a top-level browser page in a new tab. Nothing opens automatically, and no request is sent just by showing the banner.
3. The person waits for the container page to load (about 60–90 seconds), returns to the app tab and chooses **Retry**.
4. **Retry** replays the one failed request, once. If the API is awake, the banner closes and the original operation continues. If it is still asleep, the banner says so and waits for another explicit click.

There is no timer, no background retry and no automatic tab. TanStack Query's transient retries explicitly exclude this 503, so React Query does not hammer a sleeping container. Sanctum's 401 handling is unchanged: a replayed request may still trigger the ordinary session-expiry behaviour.

### 5.4 Detection and its known limitation

The exact body and headers of SnapDeploy's wake page are **not published**, and no container exists yet to capture them. Detection therefore uses evidence only:

- status **503**, and
- a body that is **not** the API's JSON error envelope (`{"success":false,"error":{...}}`).

The API's own errors always carry that envelope, so a 503 with a JSON `error` object is treated as a real API error, while a 503 with an HTML or empty body is treated as "possibly asleep". `src/services/apiWake.ts` holds the single predicate.

**What must be confirmed with a live container:** the status code of a sleeping response, its `Content-Type`, and whether the body is HTML, JSON or empty. If SnapDeploy uses a different status or a JSON body, change `isApiSleepingResponse` — the banner, retry and query behaviour stay as they are. A 503 HTML maintenance page from the API looks the same as the wake page; the banner would then say "waking up" during maintenance. If SnapDeploy turns out to wake on any request (including the Vercel rewrite), the banner simply never appears, which is harmless.

### 5.5 Flutter mobile app (proposed, not deployed)

The mobile app is not part of the Vercel projects and has no `/api` or `/sanctum` rewrite. Its release configuration must set the API origin explicitly and should use separate development/staging/release flavors. It must not use browser cookies, the CSRF cookie, `withCredentials`, or a web session.

- **Auth:** Sanctum personal access token in `Authorization: Bearer <token>`. Token issuance/expiry/revocation/logout are not designed yet; the app cannot be released before that contract exists.
- **Storage:** Android Keystore or iOS Keychain-backed secure storage; never preferences, plain files, logs, analytics, or source.
- **Sleeping API:** the mobile client receives the same 503 wake page when the container is asleep. It cannot wake the container with an API request. Show a clear message and open the SnapDeploy wake URL in an external browser, then let the person retry explicitly. Do not loop or auto-poll.
- **Distribution:** Android and iOS builds, signing, store metadata, review, staged rollout, and crash reporting. Vercel does not host, build, or distribute the mobile app.
- **Recognition:** keep the existing `RECOGNITION_ENABLED=false` deployment default unless a separately approved recognition service is reachable. Mobile parity does not authorize AI training or a new model service.
- **CORS:** not the mobile security boundary. The API still enforces authentication, ownership, and publication rules on every request.
- **Email links:** verification/password-reset deep links need an approved app-link/universal-link or web fallback design; do not assume the React web URL opens the mobile app.

## 6. Database (Supabase)

Approved 2026-12-13 (decisions P4-02 and P4-03): **Supabase Free PostgreSQL**, project in Singapore (`ap-southeast-1`), reached through its **Session Pooler**, with two roles and SSL `verify-full`.

### 6.1 Why these settings

- **Session Pooler, port 5432.** Supabase's direct connection is IPv6-only unless you buy the IPv4 add-on, and the Session Pooler is IPv4. Each connection keeps its own database session, so transactions, row locks and prepared statements behave normally. Do **not** use port 6543: that is the transaction pooler.
- **Two roles.**

  | Role | Used by | Can |
  |---|---|---|
  | `rasalanka_app` | the API on SnapDeploy (`DB_USERNAME`, connection `pgsql`) | read and write rows only; cannot create, alter or drop anything |
  | `postgres` | migrations, from your PC only (`DB_MIGRATION_USERNAME`, connection `pgsql_migrator`) | change the schema |

  Through the pooler each login has the project reference appended: `rasalanka_app.<project-ref>` and `postgres.<project-ref>`. The `postgres` password is never stored in SnapDeploy.

- **Region.** The free SnapDeploy region is US East while Supabase is in Singapore, so every database round trip crosses the Pacific (roughly 200–250 ms). Reads that make several queries are noticeably slower than on a same-region host. That is accepted for the FYP demonstration.

- **One connection per Apache worker.** The Session Pooler holds one database connection per open client. The API uses at most four (Apache workers) plus the in-container scheduler, plus one while you run migrations. Do not raise Apache's worker count above the pool size shown in Project Settings → Database.

### 6.2 Certificate

1. In the Supabase dashboard, open **Project Settings → Database → SSL Configuration** and download the CA certificate.
2. Save it as **`api/docker/supabase-ca.crt`** (exactly this name and folder). It is a public certificate, not a secret, so it is committed; the Docker image then has it at `/var/www/html/docker/supabase-ca.crt`, which is what `DB_SSLROOTCERT` points to.

**Not yet done.** The file is absent from the repository and must not be fabricated or downloaded from an unofficial source. Until the owner adds the certificate from the dashboard, `DB_SSLMODE=verify-full` cannot validate the server and the container will not connect.

### 6.3 Lock down Supabase's automatic API (you)

RasaLanka does not use Supabase's Data API. Tables created by the migrations live in the `public` schema, which that API can expose to anyone holding the project's public `anon` key.

1. Project Settings → **Data API**: turn it off (or remove `public` from the exposed schemas).
2. SQL Editor, run once (as `postgres`, before the migrations):

```sql
-- Nothing in public is reachable by Supabase's API roles, now or later.
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES    FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
```

### 6.4 Create the runtime role (you)

SQL Editor, as `postgres`. The password is **not** set here, so it never appears in SQL text or the editor's history:

```sql
CREATE ROLE rasalanka_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
GRANT CONNECT ON DATABASE postgres TO rasalanka_app;
GRANT USAGE ON SCHEMA public TO rasalanka_app;
-- Tables and sequences the migrations create (as postgres) are usable by the runtime role.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO rasalanka_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO rasalanka_app;
```

Then set its password from your PC with `psql` (installed with your local PostgreSQL), which sends it encrypted and keeps it out of any history. Generate a long random password and keep it in your password manager:

```powershell
psql "host=<pooler-host> port=5432 dbname=postgres user=postgres.<project-ref> sslmode=verify-full sslrootcert=D:/Rasa_Lanka/api/docker/supabase-ca.crt"
# at the postgres=> prompt:
\password rasalanka_app
\q
```

Write certificate paths with **forward slashes**, as above, even on Windows. In a libpq connection string (and in Laravel's `DB_SSLROOTCERT`, which is passed into one) a backslash is an escape character: a backslash path loses its backslashes and the certificate is reported as not found.

Check (SQL Editor): both must be `false`, and the last must be `true`.

```sql
SELECT has_schema_privilege('rasalanka_app', 'public', 'CREATE')  AS can_create_tables,
       has_database_privilege('rasalanka_app', 'postgres', 'CREATE') AS can_create_schemas,
       has_schema_privilege('rasalanka_app', 'public', 'USAGE')   AS can_use_schema;
```

If `can_create_tables` is `true`, `public` lets every role create tables, including `rasalanka_app`. **Do not revoke that blindly.** First check who owns the schema (in `psql`, connected as `postgres` as above):

```sql
SELECT nspowner::regrole
FROM pg_namespace
WHERE nspname = 'public';

\dn+ public
```

The first query names the schema's owner. `\dn+` lists its access privileges: `=UC/...` or `=C/...` (an empty name before `=`) means `PUBLIC` holds `CREATE`.

- If the owner is `postgres`, migrations keep `CREATE` through ownership. You can then remove the public grant with `REVOKE CREATE ON SCHEMA public FROM PUBLIC;` and run the check above again.
- If the owner is **another role** (for example `pg_database_owner`), `postgres` might be creating tables only through that `PUBLIC` grant. Before revoking, make sure `postgres` will still have `CREATE` on `public`: it must own the schema, be a member of the owning role, or hold its own explicit grant (shown as `postgres=UC/...` in `\dn+`). If it would not, stop and decide how to grant it before going further. A revoke that removes the migration role's `CREATE` makes every later migration fail.

After any change, `has_schema_privilege('postgres', 'public', 'CREATE')` must still be `true`, and `can_create_tables` for `rasalanka_app` must be `false`.

### 6.5 Run the migrations (you, from your PC, as `postgres`)

**Migrations are always manual.** The SnapDeploy container never runs them. `api/docker/entrypoint.sh` has no migration step, and there is no setting to turn one on. Free containers have no shell, the runtime role (`rasalanka_app`) cannot change the schema, and it must never be given the rights to do so. Migrations run **from your PC**, as `postgres`, through the `pgsql_migrator` connection.

The `postgres` password is typed only into the PowerShell window or `psql` prompt below. **Never** store it in SnapDeploy, in `deploy/snapdeploy.env.example`, in a `.env` file or anywhere else in the runtime environment.

Supabase Free takes **no automatic database backups** (decision P4-04). Every production migration therefore follows these steps **in this order**, with no step skipped:

1. Take a manual `pg_dump` backup.
2. Confirm the backup and store it safely.
3. Check `migrate:status`.
4. Review the SQL with `--pretend`.
5. Run the migrations with `--force --step`.
6. Apply the runtime grants.
7. Revoke runtime access to the migrations table, **last**.

Open a new **PowerShell 7** window. The variables below exist only in that window and take precedence over your local `.env`. Your local database is not touched. Write every certificate path with forward slashes (see 6.4).

```powershell
cd D:/Rasa_Lanka/api
$env:DB_HOST = "<pooler-host>"            # aws-<N>-ap-southeast-1.pooler.supabase.com
$env:DB_PORT = "5432"
$env:DB_DATABASE = "postgres"
$env:DB_SSLMODE = "verify-full"
$env:DB_SSLROOTCERT = "D:/Rasa_Lanka/api/docker/supabase-ca.crt"
$env:DB_MIGRATION_USERNAME = "postgres.<project-ref>"
$env:DB_MIGRATION_PASSWORD = Read-Host "Supabase postgres password" -MaskInput
# Session Pooler connection string for pg_dump and psql (no password in it; they prompt for it):
$conn = "host=$env:DB_HOST port=5432 dbname=postgres user=$env:DB_MIGRATION_USERNAME sslmode=verify-full sslrootcert=$env:DB_SSLROOTCERT"
```

Before you start, check two things:

- Your local `.env` must not set `DB_MIGRATION_URL`, which would override these values.
- `bootstrap\cache\config.php` must not exist, because a cached configuration ignores these values.

**Step 1: back up.** Use `pg_dump` from your local PostgreSQL. It must be the same major version as the Supabase server or newer, which your PostgreSQL 18 is. Save the file in a folder **outside the repository**:

```powershell
New-Item -ItemType Directory -Force D:/RasaLanka-db-backups | Out-Null
$backup = "D:/RasaLanka-db-backups/rasalanka-$(Get-Date -Format yyyy-MM-dd_HHmm)-before-migrate.dump"
pg_dump $conn --format=custom --schema=public --file=$backup
"pg_dump exit code: $LASTEXITCODE"
```

**Step 2: confirm the backup.** Do not continue unless all three checks pass:

- the exit code printed above is `0`;
- the file exists and is not empty (`Get-Item $backup | Select-Object Length`);
- `pg_restore --list $backup` lists the tables, including `recipes` and `users`, without errors. On the very first deployment the schema is still empty, so a near-empty list is expected then.

Keep the file somewhere private, for example in an encrypted folder or a private drive you control. It holds every account, email address and password hash. **Never** commit it to GitHub, put it inside `D:/Rasa_Lanka`, or send it to anyone. Keep at least the last few backups.

**Steps 3–5: migrate, as `postgres`.**

```powershell
# 3. Confirm the target and see what is pending.
#    On a brand-new Supabase project every migration shows "Pending".
#    If migrations you have not deployed yet show "Ran", you are pointed at your local database: stop.
php artisan migrate:status --database=pgsql_migrator

# 4. Show the SQL that would run, without running it.
php artisan migrate --database=pgsql_migrator --pretend

# 5. Apply it. --step records each migration in its own batch.
php artisan migrate --database=pgsql_migrator --force --step
```

Read the `--pretend` output before step 5. Look for anything that drops or rewrites existing data. On a brand-new project, `--pretend` first creates the empty `migrations` table; nothing else is changed. If step 5 stops with an error, stop: do not apply grants or import data. Read the error, and if data was damaged, restore from the step 1 backup (6.7).

**Steps 6–7: privileges, as `postgres`.** Connect with `psql $conn -v ON_ERROR_STOP=1` (it asks for the `postgres` password), then run the two blocks **in this order**:

```sql
-- 6. Runtime grants: covers every table and sequence, including ones the default privileges missed.
GRANT SELECT, INSERT, UPDATE, DELETE
ON ALL TABLES IN SCHEMA public
TO rasalanka_app;

GRANT USAGE, SELECT, UPDATE
ON ALL SEQUENCES IN SCHEMA public
TO rasalanka_app;
```

```sql
-- 7. Last: the runtime app has no business with the migration log.
REVOKE ALL ON TABLE public.migrations
FROM rasalanka_app;
```

Why this order and these statements:

- **Grants before the revoke.** `GRANT ... ON ALL TABLES IN SCHEMA public` includes `public.migrations`. Run after the revoke, it would give the runtime role access to that table again. The revoke must always be the last statement, every time.
- **The runtime app does not need `migrations`.** The API only reads and writes its own tables. The migration log is used only by `php artisan migrate` and `migrate:status`, which run here as `postgres`. Without access to the log, a compromised runtime role cannot rewrite the record of which migrations ran.
- **Default privileges are not enough on their own.** The `ALTER DEFAULT PRIVILEGES FOR ROLE postgres` lines in 6.4 stay in place. They only apply to tables and sequences **created by `postgres`**. Anything created by another role gets no grants and fails at runtime with "permission denied". That is why migrations must **always run as `postgres`**, and why step 6 grants explicitly every time.
- **The default privileges also cover `migrations`.** On the first run, `postgres` creates the migrations table, so the default privileges give it to `rasalanka_app`. Step 7 removes that after every migration run.

Check, still in `psql`: `SELECT has_table_privilege('rasalanka_app', 'public.migrations', 'SELECT');` must return `false`. Then leave with `\q`.

**First deployment only: load the data.** In the **same window**, load the data **as the runtime role**, which only needs to insert rows. This works after step 6; the import does not use the migrations table.

```powershell
$env:DB_CONNECTION = "pgsql"
$env:DB_USERNAME = "rasalanka_app.<project-ref>"
$env:DB_PASSWORD = Read-Host "rasalanka_app password" -MaskInput
php artisan recipes:import --dry-run
php artisan recipes:import --publish
php artisan nutrition:import
php artisan admin:create
```

When you finish, close the window, or remove the variables:

```powershell
Remove-Item Env:DB_MIGRATION_PASSWORD, Env:DB_PASSWORD, Env:DB_HOST, Env:DB_USERNAME, Env:DB_MIGRATION_USERNAME, Env:DB_SSLROOTCERT -ErrorAction SilentlyContinue
```

Never run `db:seed` in production: it creates a test user.

**Later migrations** repeat steps 1–7 in full, including a fresh backup.

The nutrition release (2026-12-20) adds the `nutrition_facts` table. After its migration and grants, run `php artisan nutrition:import` once as the runtime role, as shown above. It keeps anything already edited in the admin app. Until then the site works but shows no nutrition.

### 6.6 SnapDeploy values

`DB_HOST` = the pooler host, `DB_USERNAME` = `rasalanka_app.<project-ref>`, `DB_PASSWORD` = its password (all three entered in SnapDeploy; section 4). `DB_PORT=5432`, `DB_DATABASE=postgres`, `DB_SSLMODE=verify-full` and `DB_SSLROOTCERT=/var/www/html/docker/supabase-ca.crt` are preset in `deploy/snapdeploy.env.example`. `DB_URL` is not used: a password inside a URL must be percent-encoded, a common cause of failed logins. Copy the host and project reference exactly from the Supabase **Connect** dialog (Session pooler, URI); never paste the password into chat or a file in the repository.

### 6.7 Supabase Free limits

- **Pausing:** a free project with too little database activity for **7 days** is paused; Supabase emails a warning first. The API then fails until you click **Restore** in the dashboard (data is kept; paused free projects were restorable for 90 days at last check). Regular use of the site counts as activity; SnapDeploy's own sleeping does not keep it awake.
- **Size:** 500 MB of database per project, enough for the catalogue; sessions, cache and logs also live here.
- **Connections:** the Session Pooler holds one database connection per open client. The API uses up to 4 (Apache workers) plus the scheduler, plus one while you run migrations; check the pool size shown in Project Settings → Database.
- **Password changes:** the pooler caches credentials briefly, so logins can fail for a short while after changing a password. Wait a few minutes before concluding that a new password is wrong.
- **Restoring a backup:** a `pg_dump` file from 6.5 can be restored with `pg_restore`, into the same project or a new Supabase project. A restore into a new project brings back tables, data and grants, but **not role passwords**: passwords belong to the cluster, not the dump. In the new project, first create `rasalanka_app` again (6.3 and 6.4), then set its password by hand with `\password rasalanka_app`, and put the new host, project reference and password into SnapDeploy. Because the pooler caches credentials, the first logins after the change may still fail for a short while. Afterwards, apply 6.5 steps 6–7 again.

## 7. Photo storage

**Supabase Storage (current object-storage target; S3-compatible):**
1. Create a private bucket (no public access needed: the API streams recipe and catalogue photos through `/api/v1/media`, and customer photos are never served).
2. Create an S3-compatible access key scoped to that bucket only, using the Supabase dashboard's current Storage/S3 settings. Confirm the project supports the S3 protocol before provisioning; the endpoint, region, and key format are dashboard values, not values invented here.
3. In SnapDeploy, set `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET`, `AWS_DEFAULT_REGION` and `AWS_ENDPOINT` to the Supabase Storage S3 values shown in its dashboard. The existing `AWS_*` names are the Laravel S3-compatible adapter; they do not mean the provider is AWS.

**Cloudflare R2 (earlier planning alternative):**
1. Create a private bucket.
2. Create an R2 API token with Object Read & Write on that bucket only.
3. In SnapDeploy, set `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET`, `AWS_DEFAULT_REGION=auto` and `AWS_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com`.

Customer photos sit under `ingredient_images/` in the same private bucket and are deleted after 24 hours. `/api/v1/media` serves only `recipe_media/` and `catalog-images/`, so customer photos are never reachable by URL.

**Who can see recipe photos.** `/api/v1/media/recipe_media/...` serves a photo only while it is public: status `ready`, published, on a recipe that is published and not archived. Anything else (draft or archived recipe; unpublished, pending, failed or deleted media) is a 404 for everyone, whoever knows the URL. Admins see those photos through `/api/v1/admin/recipes/{recipe}/media/{media}/file`, which needs the admin session and the `media.view` permission and is sent `private, no-store`. Media marked `deleted` keeps its file (the status can be changed back); deleting the media item removes the file.

**Caching.** Recipe photos are sent `public, max-age=300, s-maxage=300` and catalogue photos `public, max-age=86400`, so an unpublished recipe photo disappears from browsers and Vercel's CDN within 5 minutes. The media route runs without the session middleware, so these responses never carry a session or XSRF cookie and cannot leak one through a shared cache. Every file response also has `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; sandbox`. Errors (404, 503) are not marked public.

**When storage fails.** The `s3` disk is set to throw. An upload or delete that fails returns HTTP 503 `storage_unavailable` ("File storage is temporarily unavailable. Please try again.") and is logged with the real error. Nothing is half-saved, so the request can simply be retried. The hourly clean-up keeps the row of any photo it could not delete and tries again next run.

Where a file's row is already gone (deleting an archived recipe, or cleaning up after an upload whose row could not be saved), the file is first recorded in the `pending_file_deletions` table: for a recipe, in the same transaction that deletes it. The record is removed only once storage confirms the file is deleted. `media:purge-pending` retries the rest every hour; a record keeps its attempt count and the error's class name (never its message). To check for stuck files, run `SELECT disk, storage_key, attempts, last_error FROM pending_file_deletions;` in Supabase's SQL Editor.

**If Supabase Storage is not approved or its S3 endpoint is unavailable:** any S3-compatible service works with the same variables. Cloudflare R2 and Backblaze B2 are earlier alternatives with free allowances; check their current card requirements before choosing. Never leave `MEDIA_DISK` on the local disk in production: the free container's filesystem is replaced when it wakes or is redeployed.

## 8. Runtime requirements

| Need | On the free plan |
|---|---|
| Web server | Apache in the container, on `$PORT`, bound to all interfaces. |
| Logs | Laravel `LOG_CHANNEL=stderr`, Apache and PHP errors to stdout/stderr; visible in SnapDeploy's log view. |
| Sessions, cache, rate limits, scheduler locks | PostgreSQL (`database` drivers); no Redis needed. |
| Queue | None needed: nothing is queued (`QUEUE_CONNECTION=sync`); email is sent during the request with a 10 s timeout. If sending fails, registration, password reset, verification and email change answer exactly as if it had worked (no 500, no hint whether an account exists); the error goes to SnapDeploy's logs. |
| Scheduler (hourly customer-photo clean-up and file-deletion retries) | Runs inside the web container as `www-data` (`RUN_SCHEDULER=true`). It only runs while the container is awake; both jobs catch up within an hour of the next wake-up. Free SnapDeploy has no separate cron jobs. |
| Filesystem | Nothing persistent; all uploads go to the bucket. |
| HTTPS | SnapDeploy terminates TLS; `TRUSTED_PROXIES` makes Laravel generate `https://` links and secure cookies. |

## 9. Deployment steps (after approval)

1. Prepare Supabase (sections 6.2–6.4: certificate, Data API lock-down, runtime role), create the bucket (section 7), set up Brevo. Commit `api/docker/supabase-ca.crt`.
2. Generate `APP_KEY` locally.
3. SnapDeploy → create a container from this repository, branch `main`, root directory `api`, Dockerfile `Dockerfile`, port `8080`, **Free** plan, region US East. Enter the *you* values from `deploy/snapdeploy.env.example` (section 4). If SnapDeploy asks for a payment card, stop.
4. Deploy, then check `https://<api-host>/up` returns `{"status":"up"}`. Expect the first page load to take 60–90 seconds.
5. From your PC, take the `pg_dump` backup, then run the migrations, grants, migrations-table revoke and data import (section 6.5, in that order), then add `DB_HOST`, `DB_USERNAME` and `DB_PASSWORD` in SnapDeploy if not done yet.
6. Replace the placeholder host in both `vercel.json` files (section 5.2), set `VITE_API_URL` and `VITE_API_WAKE_URL` in both Vercel projects, commit, push and redeploy both.
7. Smoke test, in both apps, with the browser's developer tools (Network tab) open. Stop and fix before real use if any check fails.

   **Forwarding (customer app):**
   - `https://<customer>.vercel.app/api/v1/recipes?search=curry`: JSON, and only matching recipes (the query string arrived).
   - The response comes from the API (JSON, not the app's HTML) and has `Cache-Control: no-cache, private`.
   - A deep link such as `/recipes/1`, refreshed: the app loads (the catch-all still works).

   **Cookies and methods:**
   - Open the login page. `GET /sanctum/csrf-cookie` returns 204 with `Set-Cookie` headers for `XSRF-TOKEN` and the session cookie, both `Secure`; Application → Cookies shows them under the **Vercel** address.
   - Register, then log in: the `POST`s succeed and `/api/v1/auth/me` (or the account page) shows the customer, so the session cookie went to the API and back.
   - Save and unsave a recipe (`POST` and `DELETE`), edit the profile (`PATCH`): each succeeds.
   - Log out, then reload: still logged out.

   **Admin app:**
   - Admin login and MFA enrolment.
   - Upload a recipe photo to an unpublished recipe: it shows in the admin app (preview route, `Cache-Control: private, no-store`). Its `/api/v1/media/...` address opened in a private window returns 404.
   - Publish the recipe and the photo: the customer app shows it, from `/api/v1/media/...` with `public, max-age=300`, and with no `Set-Cookie`.
   - Force a redeploy (or wait for a wake-up), then confirm the photo is still there (it lives in the bucket).

   **Email:**
   - Password reset for a real address arrives. If it does not, look in SnapDeploy's logs: "TLS required" means STARTTLS failed on port 2525; an authentication error means the Brevo SMTP login or key is wrong.

   **Operations:**
   - In SnapDeploy's logs, `schedule:work` started without errors, and after an hour `ingredient-images:prune` and `media:purge-pending` ran while the container was awake.

8. **Mobile (proposed; only after separate authorization).** Build the Flutter app with the release API base URL, verify bearer-token login/logout/revocation, secure storage, the sleeping-API message, camera/gallery permissions, and the same six-category/quantity behavior. Sign and distribute through the approved Android/iOS channels. Do not add the mobile app to Vercel. No mobile build has been run.

### 9.1 Sleep and wake test (Option B)

1. Leave the API idle for about 15 minutes, or redeploy and wait for it to sleep. Do not keep a tab polling.
2. Open the customer app and navigate: the request should fail with 503 and the **The RasaLanka API is waking up** banner should appear, with no new tab opening by itself.
3. Choose **Open wake-up page** once: the SnapDeploy container page opens as a top-level page in a new tab. Confirm its URL equals `VITE_API_WAKE_URL`.
4. Wait until that page loads (60–90 seconds), return to the app and choose **Retry**. The original request should now succeed and the banner should close.
5. Repeat on the admin login screen. Confirm that **Retry** is never pressed automatically and that the request count in the Network tab increases only by one per click.
6. Sign in, leave the app open until the container sleeps again, then perform an action: the banner must appear, and after waking and retrying the session must still work (sessions live in PostgreSQL, not in the container).
7. Open the app in two tabs while the API is asleep: each tab shows the banner, but neither retries on its own.

Record the status, `Content-Type` and body of the sleeping response while doing step 2; that is the confirmation needed in section 5.4.

## 10. Limitations of this $0 deployment

- **Not production.** Option B is for FYP demonstration and staging. A user who does not open the wake-up page, or who arrives through an automated client, cannot be served while the container sleeps.
- **Sleep:** after about 15 idle minutes the next request gets the wake page and needs a browser visit plus 60–90 seconds. Vercel forwards requests for up to 120 seconds, but a rewrite cannot wake the container.
- **100 container-hours per month**, shared across up to four containers. The monthly allowance is consumed only while awake, but a forgotten open tab that keeps requesting will keep it awake.
- **5 deploys per 12 hours (10 per day).** A push to the linked branch deploys automatically and counts even if the build fails. Heavy iteration can exhaust the quota for the day.
- **No persistent disk.** Uploads must use object storage; logs go to stderr.
- **No separate cron or worker.** The scheduler only runs while the container is awake (section 8).
- **One free region (US East)** while Supabase is in Singapore: every database round trip crosses the Pacific.
- **No custom domain on Free,** so the Vercel rewrite is mandatory for cookie authentication.
- **Mobile cannot rely on the Vercel rewrite.** The Flutter app calls the API directly and must handle the sleeping 503 itself; it cannot wake the container with a request and needs an external browser wake-up step.
- **Mobile release is separate.** Android/iOS signing, store review, staged rollout, crash reporting, and token-lifecycle security are not covered by the Vercel deployment. The app is not implemented.
- **Request size through Vercel:** check Vercel's current limit for forwarded request bodies; customer photos can be up to 5 MB. Direct mobile uploads must respect the same API limit.
- **Object storage:** the current target is Supabase Storage's S3-compatible bucket; Cloudflare R2 remains an earlier alternative. Verify the provider's card, quota and egress terms before provisioning; free allowances are smaller than paid plans.
- **Vercel Hobby** is for non-commercial use.
- **Supabase free:** 500 MB of data; paused after 7 days without activity until restored by hand (section 6.7).
- **Preview deployments** cannot sign in, and would use the production API (section 5.2).
- **Recognition service** is not part of this deployment; recognition stays off.
- **Direct access to the container's own URL** bypasses Vercel, so a caller can fake `X-Forwarded-For` there and get around IP-based rate limits. Logins are still protected by password, MFA and the email-based limits.

## 11. What is not verified yet

| Item | Why it matters | What is needed |
|---|---|---|
| The sleeping response's status, headers and body | The wake banner's detection (section 5.4) is based on a documented 503 plus a non-JSON body. If SnapDeploy differs, detection must change. | One capture from a live sleeping container, or SnapDeploy's official description. |
| Build, port and health-check behaviour | The image has never been built by SnapDeploy (ARM64) and the platform may choose its own port. | The first deployment's build log, start log and `/up` check. |
| Whether a Vercel rewrite can trigger a wake | Documented behaviour says only a browser visit wakes it. If a rewrite does wake it, the banner never appears. | The sleep test in 9.1, with and without a browser visit. |
| `api/docker/supabase-ca.crt` | `verify-full` cannot work without the official certificate. | The owner downloads it from the Supabase dashboard and commits it. |
| `pending_file_deletions` migration | A 17th migration exists locally and has not been applied anywhere. | A manual, backed-up migration run (section 6.5). |
| Flutter app, token lifecycle, and mobile release | No mobile project, token endpoint, signed build, store listing, or acceptance run exists. | Separate mobile authorization and M0–M6 evidence; review the token design before any app build. |
| Free-tier numbers | Published limits change. | Re-check the SnapDeploy dashboard before provisioning. |
