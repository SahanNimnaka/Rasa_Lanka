# RasaLanka 2.0 — System Architecture

**Status:** Planning baseline approved in P3-01 through P3-15 on 2026-12-09; implementation details and production provisioning remain gated. Customer PWA and M1 Laravel/Sanctum auth foundation exist locally; admin and recipe-domain behavior remain unimplemented.

## Context and components

```text
Customer browser/PWA ───┐
                        ├─ HTTPS, JSON /api/v1 ─ Laravel application
Admin browser ──────────┘                            ├─ PostgreSQL
                                                     ├─ Private object storage
                                                     ├─ Queue/cache (deployment-dependent)
                                                     └─ Future RecognitionPort
```

### Frontends

- Owner decision P1-02: maintain separate customer and admin frontend applications using one shared Laravel API. Both use typed API contracts/client conventions, but do not share role assumptions or expose privileged operations as a security shortcut.
- Customer app is mobile-first and installable where supported. Camera capture is progressive enhancement with file input fallback.
- Admin app has its own route tree, shell, login UX, and permission-aware UI. Its controls are usability hints; server authorization remains mandatory.
- Avoid sharing too much UI: share only stable API types/client and truly common low-level primitives.

### Laravel API

- Versioned JSON REST interface at `/api/v1`.
- Controllers/route handlers perform transport concerns; request validation, authorization policies, application services, Eloquent persistence, and API resource/response mapping have clear responsibilities.
- Domain areas: identity/access, customer pantry, catalog, recommendations, cooking progress (if approved), media, and admin/audit.
- Transactions protect related catalog updates (recipe, ingredients, categories, instructions, video metadata).
- Laravel validation, ORM, filesystem, logging, rate limiting, queues, and policies are preferred over parallel packages where built-in features suffice.

### PostgreSQL and media

- PostgreSQL is the source of truth for identities, permissions, catalog, pantry, media metadata, and audit records.
- Store media bytes in non-public object storage or a protected disk; retain opaque storage keys and metadata in PostgreSQL. Do not store large video binaries in PostgreSQL.
- Owner direction: keep approved recipe media public and separate from private customer uploads. P3-11 sets temporary customer ingredient-image retention to 24 hours; access, deletion, and cleanup implementation must still be verified before upload implementation.
- Object storage, CDN, queue, and cache providers are deployment decisions, not assumed vendors.

## Frontend deployment choice

**Recommendation: two frontend applications in one repository.**

Advantages: clearer customer/admin separation, independent deployments and CSP/configuration, separate route bundles, and easier admin-only product evolution. Tradeoffs: more build/deployment setup, duplicate auth/API wiring unless shared deliberately, and cross-origin cookie/CORS complexity.

Alternative: one React app with distinct `/` and `/admin` route shells. It reduces deployment/configuration work but couples release cadence, bundles, and frontend route security assumptions. It still cannot replace API RBAC. Choose this only if team size and hosting simplicity outweigh separation.

Separate apps are selected by the owner. Use `localhost` consistently for local browser/API development. Exact production origins remain deferred until a hosting provider is selected. Before production auth implementation, decide cookie scope, CSRF, CORS allow-list, and session separation; cross-site deployments may require a different auth model.

## Approved planning baseline

- P3-01 is approved: React 19/TypeScript/Vite 8/Tailwind 4; Laravel 13/PHP 8.5/Sanctum; PostgreSQL 18/Node 24; separate customer and admin frontends sharing one Laravel API.
- P3-02 is approved: Cloudflare Pages for customer/admin frontends; Render Singapore for Laravel and PostgreSQL; Cloudflare R2 for image/object storage; Cloudflare Stream for video delivery.
- P3-02 approves this topology as the planning target, not as provisioned infrastructure. Provider compatibility, exact origins, regional/cost parameters, account credentials, and actual deployment remain gated by a separate implementation authorization.

## Authentication and authorization

- Browser SPA: prefer Laravel Sanctum's stateful cookie/session flow, CSRF protection, secure/HttpOnly cookies, HTTPS, and exact stateful-domain/CORS configuration.
- Do not put first-party session credentials in browser local storage. Use a separate bearer-token path only if a real non-browser/mobile client requires it.
- One user identity model may hold customer/admin roles; admin login can have a dedicated endpoint/UX while authorization is based on server-side roles and fine-grained permissions.
- Apply least privilege, route middleware, policies, and resource-level checks. Never trust a submitted user ID or frontend role.
- P3-07 requires MFA for every admin account and records Super Admin, Content Admin, and Support Admin as the named role baseline. Enrollment, recovery, action-level grants, and emergency-access process remain implementation gates.
- P3-08 requires customer email verification and password reset, permits suspension/reactivation/export only for owner-approved admin roles, and sets a 30-day account-deletion grace period. Email delivery and the exact admin action matrix remain open.
- P3-06 sets customer idle/absolute session limits at 30 minutes/8 hours and admin limits at 15 minutes/8 hours. M1 now enforces the customer absolute limit on current-user requests; the admin policy remains unimplemented.
- Rate limit login, password reset, recognition mock/upload, and expensive search/recommendation endpoints.

## Recognition integration boundary (deferred)

Define an application-level `IngredientRecognitionPort` contract that accepts a validated, temporary image reference and returns a versioned result structure (ingredient candidates, confidence if relevant, status/source, and correlation ID). The initial adapter is deterministic mock/manual behavior and clearly labels results as simulated. Customer edits are authoritative and persisted as manual pantry entries.

The API/service boundary should permit a later remote provider without changing recipe matching or frontend contracts. Do not train, deploy, invoke, or create datasets/model pipelines now. Do not send images to an external provider in this phase. Set upload retention and deletion behavior before accepting real customer images.

## API contract, errors, and observability

- `/api/v1` contract with stable resource naming, pagination, filters, and field-level validation.
- Use JSON consistently; standardize a success shape and an error shape containing a stable machine code, human message, optional field errors, and request/correlation ID.
- Expected distinctions include 401 unauthenticated, 403 forbidden, 404 absent resource, 409 lifecycle/conflict, 413 too large, 415 unsupported media, 422 validation failure, and 429 rate limited.
- Do not leak stack traces, SQL, tokens, filesystem paths, or private customer details in errors.
- Structured logs include request ID, actor ID when authorized, action/resource, latency and outcome; exclude passwords, bearer/session tokens, and unnecessary image/user content.
- Monitor API health, error rates, upload failures/storage, queue backlog if used, and database connection/query health. Retain audit and application logs under an approved policy.

## PWA, media, and offline behavior

- HTTPS is required in production for service workers and camera permission.
- Cache the application shell and carefully selected public static assets. Do not cache authenticated API responses, admin pages, CSRF/session material, private images, or uploads in a shared service-worker cache by default.
- Offline mode should clearly distinguish cached public recipe reading from features requiring an API. Queueing pantry changes or uploads offline is not assumed.
- Support only explicitly tested browser media formats. Videos need mobile-responsive playback, metadata, thumbnails, and byte-range capable serving/CDN behavior.
- Video transcoding, adaptive bitrate, subtitles/captions, external video embeds, size caps, and processing queues need product decisions.

## Security boundaries

1. Browser clients are untrusted; server validation and authorization are decisive.
2. Files are untrusted; inspect allowed extension, MIME, actual content/signature, size, and ownership; generate storage keys; scan/transform where operationally available.
3. Object store is private by default; URLs are not authorization tokens unless short-lived and scoped.
4. Database role is least-privilege, reachable only from the application/private network, encrypted in transit, and not exposed to browsers.
5. Production secrets are injected through a secrets manager/platform and never committed.
6. Admin changes and sensitive data access follow explicit permission and audit policies.

## Resilience and transactions

- Use database transactions for cross-table recipe edits and finalization of uploaded media metadata.
- For large uploads, use resumable/presigned upload only if the chosen provider and UX justify the additional finalize/cleanup workflow; otherwise begin with bounded API-mediated uploads.
- Ensure orphaned object cleanup and failed upload cleanup are designed before production.
- Use background jobs for genuinely long-running media operations if such processing is approved. No AI jobs are in scope.

## Deployment environments

Required separation: local development, CI/test, staging, production. Keep environment configuration outside source, use TLS end-to-end where supported, apply migrations through reviewed release steps, and schedule encrypted backups with restore tests. P3-02 selects the planning topology; final cost, service configuration, secrets, monitoring, and recovery procedures remain deployment gates. P3-15 sets a 24-hour RPO, 4-hour RTO, encrypted provider-native/PITR backups where available, daily logical backups, monthly restore tests, and quarterly media/orphan review as targets; verify the selected services can meet them before production. A successful restore test is required before release.

## Hosting comparison and selected planning topology

P3-02 selects Cloudflare Pages + Render Singapore + R2 + Stream as the planning topology. The alternatives below remain comparison material, not selected providers. Prices/limits were checked on 2026-12-08 and are indicative snapshots, not a quote; recalculate costs and verify compatibility before provisioning.

| Option | Suitable use | Strengths | Limitations / cost notes |
|---|---|---|---|
| **Cloudflare Pages + Render + R2 + Stream (recommended for review)** | Static React sites; containerized Laravel API and managed PostgreSQL; images and videos on purpose-built services. | Pages serves static assets from global CDN; Render offers Singapore services/datastores and managed Postgres; R2 has no egress bandwidth charge and a published 10 GB-month/1M Class A/10M Class B monthly free allowance; Stream performs encoding/adaptive delivery and supports signed URLs/direct uploads. Separates application compute from durable media. | Multiple vendors and credentials/CORS/webhook configuration. Render free web services sleep after 15 minutes; free filesystem is ephemeral; free Postgres expires after 30 days and is explicitly not for production. Render's published paid examples show a $25/mo 1 CPU/2 GB web service and $19/mo 0.5 CPU/1 GB Postgres; paid workspace/bandwidth terms may add cost. Stream lists $5 per 1,000 minutes stored and $1 per 1,000 minutes delivered; not a free video tier. R2 adds operation charges above its allowance. |
| **Laravel Cloud + external PostgreSQL/media** | Laravel-first deployment where platform integrations and scale-to-zero are valuable. | Laravel-native deploy/environments, usage controls, managed queues, custom domains; current Starter is $5/month plus usage with $5 credits, Growth $20/month plus usage. | Laravel Cloud docs reviewed surfaced Laravel MySQL as a managed database product, not confirmation of managed PostgreSQL. Verify PostgreSQL connectivity/region/private networking and full cost before selection; keep external PostgreSQL if needed. |
| **AWS Elastic Beanstalk or container services + RDS PostgreSQL + S3/CloudFront** | More production control, security/networking options, and future scale. | S3/RDS mature services; RDS has backups/PITR/high availability options; Elastic Beanstalk itself has no extra fee. | More setup/operations and cost dimensions: compute, load balancer, database, storage, requests, data transfer, backups, networking. AWS Free Tier/RDS benefits depend on eligibility and are time-bounded for new accounts; not a durable free production plan. Requires cost alerts and a region-specific calculator estimate. |
| **Render for frontends and API** | Simplest single-platform deployment alternative. | Static sites are globally CDN-backed; one provider for static frontend, web service, and PostgreSQL. | Free services/database have the production limitations above. Workspace paid plan/bandwidth may be a factor. A single platform reduces integration work but media still needs durable external storage or paid persistent storage. |

### Approved topology (planning only)

```text
app.example.com ── Cloudflare Pages (customer PWA) ──┐
admin.example.com ─ Cloudflare Pages (admin SPA) ────┼─ HTTPS + credentialed same-site requests
                                                     ▼
api.example.com ── Render Singapore (Laravel) ───── PostgreSQL (same region/private network)
      ├── R2 private originals / approved recipe image delivery
      └── Stream signed playback / admin direct-upload URLs for videos
```

Use one owned registrable domain so the browser apps and API can be configured as same-site; allow only exact frontend origins in CORS, use credentialed requests and the appropriate Sanctum stateful-domain/CSRF configuration, and verify cookies in browser tests. A shared same-site session is not an authorization boundary: the API must enforce admin role/permission checks. Confirm region/data residency and DNS before selecting providers.

### Media storage plan

- **Customer ingredient images:** private, owner-scoped, temporary, non-cacheable, and deleted after 24 hours under P3-11; implementation must verify expiry/deletion.
- **Recipe/catalog images and thumbnails:** object storage (R2/S3-compatible) with generated keys and metadata in PostgreSQL. Keep uploaded originals private/quarantined; publish only approved assets, delivered via controlled CDN or scoped signed URLs. Image resizing/transform service is optional, not a launch dependency.
- **Recipe videos:** Cloudflare Stream is recommended over serving large originals from a Laravel web server: it accepts secure one-time direct uploads, handles encoding, adaptive bitrate playback and signed access, and bills by storage/delivery minutes. Keep video UID, title/description, thumbnail, duration, display order, publish state, and lifecycle metadata in `recipe_videos`. Do not expose the Stream API token to browsers.
- **Alternative:** R2/S3 can store source video files, but then the team owns browser-compatible encoding, range delivery/CDN, format/size policy, and potentially egress charges. Prefer this only if videos are small/few and provider-managed playback is not approved.
- **Application disk:** use only for short-lived staging/cache. Do not rely on local filesystem for user or recipe uploads: application instances may be ephemeral, horizontal scaling creates consistency issues, and app backups do not automatically provide object lifecycle/versioning.
- **Replacement/deletion:** stage new object, validate/confirm upload, atomically update DB metadata, then asynchronously delete superseded object after a rollback window. Reconcile orphaned uploads and DB references. Publish state belongs to both video and recipe.

### Deferred recognition service

The target boundary can later call a separately deployed recognition service behind the Laravel API. The present approved baseline remains mock/manual only. If real AI integration is later approved, define network isolation, authentication, timeouts, data-retention/consent, response validation, rate/cost limits, and fail-open/fail-closed behavior before a provider is selected. No AI service is included in the proposed deployment now.

## Review notes (unapproved)

- The earlier blanket “private object storage” recommendation needs separate public/private treatment: user images and originals should be private, whereas published catalogue media may require a public CDN or short-lived signed playback. Avoid an unsigned private-origin URL in public API payloads.
- The architecture names one identity model and distinct admin/customer UX but does not state whether sessions are shared. Prefer one server-side session with distinct admin authorization checks unless an isolation requirement justifies a separate cookie/guard design.
- The exact Laravel Cloud PostgreSQL offering was not verified in the reviewed docs; do not assume it satisfies the PostgreSQL requirement.

## Provider documentation sources

- [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- [Cloudflare Stream features](https://developers.cloudflare.com/stream/)
- [Cloudflare Stream pricing](https://developers.cloudflare.com/stream/pricing/)
- [Cloudflare direct creator uploads](https://developers.cloudflare.com/stream/uploading-videos/direct-creator-uploads/)
- [Render pricing](https://render.com/pricing)
- [Render free service limits](https://render.com/docs/free)
- [Render regions](https://render.com/docs/regions)
- [Render PostgreSQL](https://render.com/docs/postgresql)
- [Laravel Cloud pricing](https://cloud.laravel.com/pricing)
- [AWS Elastic Beanstalk pricing](https://aws.amazon.com/elasticbeanstalk/pricing/)
- [Amazon RDS for PostgreSQL pricing](https://aws.amazon.com/rds/postgresql/pricing/)
- [Amazon S3 pricing](https://aws.amazon.com/s3/pricing/)
