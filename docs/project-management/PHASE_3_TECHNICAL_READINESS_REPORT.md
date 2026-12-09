# RasaLanka 2.0 — Phase 3 Technical Readiness Report

**Status:** **HISTORICAL READINESS REPORT — CURRENT STATUS IS SUPERSEDED BY BACKGROUND_SETUP_FINAL_REPORT.md**
**Review date:** 2026-12-09
**Scope:** architecture, compatibility, customer/admin/frontend structure, Laravel API, PostgreSQL, database/API concepts, security, hosting/operations, Git/GitHub, and development standards
**Implementation status:** Original Phase 3 review was read-only. A separate M1 foundation authorization was granted and implemented on 2026-12-09 (customer auth, OpenAPI foundation, local framework migrations, CI setup, repository visibility change); delivery remains pending owner review. See the post-approval update below.

> **Current-state correction (2026-12-09):** The owner supplied four M1 findings in the current conversation; they were mapped to implementation/tests and locally verified. The current M1 tree is still uncommitted and requires owner review. Email verification/password reset and production/admin session configuration remain gaps. The final report and roadmap supersede this document's earlier development-readiness conclusion; do not begin the next milestone without owner review and explicit authorization.

## 1. Executive determination

The authorized pre-development fixes have been assessed. Laravel APP_KEY and localhost consistency are complete. PostgreSQL role separation and both Laravel connections are verified. GitHub branch-protection verification was initially blocked because authenticated owner/admin access was unavailable; it was later completed and then superseded by the M1 private-visibility/plan limitation recorded below.

The project remains under a separate explicit development authorization gate.

The existing project has a compatible customer PWA and Laravel/Sanctum scaffold, but the customer/admin and API implementation is incomplete. The repository also has pre-existing uncommitted changes that must be preserved.

### Post-approval update — 2026-12-09 (M1 foundation)

- **Authorization:** the owner granted a separate, foundation-scoped M1 authorization and explicitly authorized changing the repository to private.
- **GitHub:** repository visibility changed from public to private; default branch remains `main`. CI `.github/workflows/ci.yml` is active and its first run (#48251458673) completed successfully for both the Laravel API and customer frontend jobs.
- **Protection limitation:** the `protect-main` ruleset (id `29084104`, `deletion` + `non_fast_forward`, 0 bypass) was verified active while the repository was public. After the private-visibility change, GitHub Free returns 403 for ruleset APIs and `main` reports `protected=false` (“Upgrade to GitHub Pro or make this repository public to enable this feature”). Enforced force-push/branch-deletion protection is therefore deferred until a plan upgrade or an approved alternative.
- **Database:** the existing framework/Sanctum foundation migrations were executed locally through `rasalanka_migrator`; `rasalanka_app` runtime DML was verified. No recipe/catalog/pantry domain table exists.
- **Application:** stateful Sanctum customer auth, the `/api/v1` success/error envelope, pagination convention and an OpenAPI foundation (auth + contract-only catalog reads) were implemented. Recipe import, recipe-domain implementation, admin implementation and production deployment were not performed.
- **Delivery:** not committed or pushed; owner review is pending.

## 2. Verified and finalized

### Authorized pre-development fixes — 2026-12-09

| Task | Status | Result |
|---|---|---|
| PostgreSQL security | **Verified** | `rasalanka_app` is NOSUPERUSER/NOCREATEDB/NOCREATEROLE with public CREATE false. `rasalanka_migrator` is NOINHERIT with public USAGE/CREATE. Default table/sequence privileges are configured for the runtime role. |
| Laravel APP_KEY | **Verified** | A missing key was generated using Laravel's supported `key:generate --force` command. The value exists only in ignored `api/.env`; no value was copied to reports or Git. |
| Localhost consistency | **Verified** | Customer `.env.example`, customer README and the Axios fallback now use `http://localhost:8000`; no stale `127.0.0.1:8000` example remains. Frontend lint, 218 tests and build passed. |
| GitHub branch protection | **Configured, then plan-limited** | Authenticated verification on 2026-12-09 confirmed the active `protect-main` ruleset and a successful CI run. After the authorized switch to a private repository, GitHub Free disabled ruleset access; `main` now reports `protected=false`. CI remains active. Re-enable protection after a plan upgrade or approved alternative. |

### Repository and worktree

- Repository root: `D:\Rasa_Lanka`.
- Branch: `main`.
- Remote: `SahanNimnaka/Rasa_Lanka`.
- The existing worktree contains the pre-existing modified, deleted and untracked paths reported by the repository audit.
- No files were staged, committed, reset, cleaned or pushed during Phase 3 preparation.

### Runtime compatibility

| Component | Verified |
|---|---|
| Node.js / npm | 24.23.0 / 11.21.3 |
| PHP / Composer | 8.5.13 / 2.11.3 |
| Laravel / Sanctum | 13.45.0 / 4.5.0 |
| Customer dependencies | Lockfile tree resolves; `npm ls --depth=0` succeeded |
| PostgreSQL installations | 18.7 on the 18 service; 19.0 on the 19 service |
| Composer platform requirements | `composer check-platform-reqs --no-dev` passed |

Laravel 13 officially supports PHP 8.3–8.5 and security fixes through 2028-03-17. PHP 8.5 remains compatible with the installed Laravel 13 scaffold. PostgreSQL 18.7 and 19.0 are both upstream-supported as of the verification date; PostgreSQL 18 is the lower-risk provisional production baseline pending host/provider support.

### Customer frontend

- React 19.3.1, Vite 8.3.8, TypeScript 6.0.3, Tailwind 4.3.5 and the PWA integration resolve.
- `npm run build` succeeded.
- `npm run lint` passed.
- `npm test` passed: 40 test files and 218 tests.
- Build warning: the main JavaScript bundle exceeds 500 kB; code-splitting is a post-readiness development quality item, not a blocker for accepting the baseline.

### Laravel API

- Laravel 13.45.0 is compatible with PHP 8.5.13.
- The API is configured for `/api/v1`.
- The existing route inventory contains:
  - `/`
  - `GET /api/v1/user`
  - `sanctum/csrf-cookie`
  - `/storage/{path}` local filesystem routes
  - `/up`
- The `/api/v1/user` route is Sanctum-protected.
- Only framework, Sanctum and baseline cache/job/user migrations are present.
- No RasaLanka recipe/catalog/pantry domain migration or controller exists.

### PostgreSQL

- **Verified:** PostgreSQL 18.7 is running on port 5433.
- **Verified:** database `rasalanka` contained 0 tables at the original verification. Under the later M1 authorization, the existing framework/Sanctum foundation migrations were applied; no recipe/catalog/pantry domain table exists.
- **Verified:** Laravel `pgsql` connection to `127.0.0.1:5433` succeeds through `rasalanka_app`.
- **Verified:** `php artisan db:show` reports PostgreSQL 18.7, database `rasalanka`, host `127.0.0.1`, port `5433`, username `rasalanka_app`, and 0 tables.
- **Verified:** read-only role checks show login is allowed, database CONNECT is allowed, public-schema USAGE is allowed, and `rasalanka_app` is not a superuser and cannot create databases or roles.
- **Verified role separation:** `rasalanka_app` is a LOGIN role without superuser, database-creation or role-creation privileges. It has database CONNECT and public-schema USAGE; public-schema CREATE is false.
- **Verified migration role:** `rasalanka_migrator` is a NOINHERIT LOGIN role without superuser, database-creation or role-creation privileges. It has database CONNECT and public-schema USAGE/CREATE for migrations.
- **Verified default privileges:** objects created by `rasalanka_migrator` grant `rasalanka_app` table privileges `SELECT, INSERT, UPDATE, DELETE` and sequence privileges `USAGE, SELECT, UPDATE`.
- **Laravel configuration:** a named `pgsql_migrator` connection now reads host/port/database from the existing PostgreSQL settings and credentials from `DB_MIGRATION_USERNAME` / `DB_MIGRATION_PASSWORD`. The default runtime connection remains `pgsql`.

### Laravel test and secret configuration

- **Verified:** `phpunit.xml` uses SQLite `:memory:` with `DB_CONNECTION=sqlite`; the current 8-test suite is isolated from the PostgreSQL application database.
- **Verified:** Laravel executed 8 tests with 51 assertions successfully, including unit, API authentication, CORS, error handling and example feature tests.
- **Not verified:** no PostgreSQL test database or test role exists as a verified integration-test target.
- **Verified:** `api/.env` exists and is ignored by Git; `.env.example` files remain trackable.
- **Verified fix:** `APP_KEY` was missing and has been generated locally with Laravel's supported `key:generate` command. It exists only in ignored `api/.env`; no key value is recorded in reports or Git.
- **Pre-development setting:** `APP_DEBUG=true` is acceptable only for local development and must be false for production.
- **Verified origin consistency:** CORS and Sanctum allow `localhost:5173`; customer `.env.example`, README and the Axios fallback now use `http://localhost:8000`.

### Architecture and repository layout

Finalized as the implementation target, subject to owner approval of the implementation baseline:

- Separate customer PWA and separate admin SPA in one monorepo.
- Shared versioned `/api/v1` Laravel API.
- Laravel Sanctum stateful cookie/CSRF authentication for first-party browser clients.
- Server-side authorization through middleware, policies and named least-privilege admin roles.
- PostgreSQL as the source of truth for structured data.
- Object storage/CDN for public or private media; media bytes are not stored in PostgreSQL.
- Initial recognition implementation is mock/manual only, behind a replaceable port.
- No AI model, dataset, provider integration or training pipeline.

### Product and security directions

Preserved owner directions:

- Exactly six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin.
- Exactly one main category per recipe.
- Jack and Polos remain under Jackfruit while preserving separate identity/origin.
- Canonical category names cannot be created, deleted or renamed by admins.
- Customer email verification and password reset are required.
- Mandatory MFA is required for every admin account.
- Customer uploads are private and temporary.
- Approved recipe media is public.
- Final quantity representation preserves source wording and defers parsed/normalized schema until approved.
- Phase 2 existing-dataset workbook approval and P2 limitations remain authoritative.

## 3. Recommendations adopted for development readiness

1. **Runtime baseline:** Node 24, PHP 8.5, PostgreSQL 18, Laravel 13 and Vite 8.
2. **Frontend:** separate customer/admin builds in one repository. TanStack Query is suitable for server state; Redux/Zustand is not required initially.
3. **HTTP contract:** `/api/v1`, stable JSON success/error envelopes, pagination and request IDs.
4. **Auth:** Sanctum stateful cookie/CSRF sessions for first-party browser clients. Do not place first-party session credentials in browser local storage.
5. **Database:** PostgreSQL 18 latest supported minor; verify the selected managed/provider host, driver, backup/PITR and restore behavior before use.
6. **Schema:** conceptual one-main-category design is suitable, but quantity text/ranges require a nullable numeric-plus-source-text quantity model rather than mandatory numeric `amount`.
7. **Media:** public catalog media and private customer uploads must use separate storage/publication lifecycles.
8. **Operations:** separate local, test/CI, staging and production environments; reviewed migrations and a timed restore test before release.
9. **Git:** owner-approved workflow recorded 2026-12-09 (P3-13): private single-developer project; direct commits and pushes to `main` allowed; PRs not required; mandatory reviewer approval not required; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. Implemented under M1: private visibility and active CI. GitHub Free disables rulesets on private repositories, so enforced protection is deferred; no force-push or history rewriting regardless.

## 4. Resolved technical decisions

| Decision | Final Phase 3 position |
|---|---|
| Repository organization | Monorepo is recommended; PHP/Node lockfiles remain independent |
| Frontend topology | Separate customer/admin apps, shared API |
| API style | Versioned Laravel JSON REST |
| Customer auth | Sanctum stateful browser session |
| Admin auth | Same identity model; dedicated UX and server-side MFA/RBAC |
| Database | PostgreSQL |
| Core server stack | Laravel 13, PHP 8.5 |
| PWA tooling | Vite 8/PWA integration |
| Category scope | Fixed six-category set; Jack/Polos under Jackfruit |
| Recognition | Mock/manual; no AI provider/model |
| Quantity preservation | Source text must remain preserved; final schema is deferred |
| Git history | Preserve existing worktree; no force-push/history rewrite; force pushes must be blocked by GitHub rules when configured |
| P3-01 provisional technology baseline | **Owner approved 2026-12-09:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Laravel 13, PHP 8.5, PostgreSQL 18, Node.js 24, Laravel Sanctum; separate customer/admin frontends share one Laravel API. Compatibility must be rechecked before implementation. |
| P3-02 hosting topology | **Owner approved 2026-12-09:** Cloudflare Pages + Render Singapore + Cloudflare R2 + Cloudflare Stream. Region, budget, exact origins, provider compatibility and infrastructure provisioning remain later gates. |

## 5. Unresolved technical decisions

### Implementation-affecting decisions

| Item | Decision needed | Evidence-based recommendation | Release gate |
|---|---|---|---|
| Exact runtime pins | Lock Node, PHP, PostgreSQL minor and package majors in CI/deployment | Node 24.23.0, PHP 8.5.13 and PostgreSQL 18.7 as a provisional baseline; recheck host support | Before implementation approval |
| PostgreSQL app connection | Confirm selected port, database, role and credential provisioning | Use PostgreSQL 18 at port 5433 locally if provider/role evidence confirms it; do not assume 19 | Before local integration |
| Hosting/provider | Confirm exact region, budget, cost limits and provider compatibility; infrastructure provisioning remains gated | P3-02 approved Cloudflare Pages + Render Singapore + R2/Stream as the planning baseline | Before infrastructure approval |
| Production origins | Select customer/admin/API domains | Use exact HTTPS origins for CORS, cookie scope and Sanctum | Before auth implementation |
| Admin role/action matrix | Name roles and map actions | Small named least-privilege roles plus policies; do not authorize by frontend role | Before admin implementation |
| Admin MFA/session policy | Choose MFA provider/method, enrollment, recovery, expiry and revocation | Mandatory MFA; TOTP/passkeys/approved provider if supported; define exact operational process | Before admin auth implementation |
| Customer account lifecycle | Choose suspension, deletion and export behavior and email provider | Implement verification/reset; define lifecycle before public release | Before account implementation |
| Guest recommendations | Allow guest pantry/recommendations or require sign-in | Sign-in is safer for MVP; if guest mode is later chosen, keep pantry non-persistent | Before recommendation API |
| Recommendation/ranking policy | Define exact/partial match, quantity, exclusions and ranking | Compare only unit-compatible quantities; otherwise report ingredient presence | Before recommendations |
| Serving/range display | Define rounding, fractions and range/free-text behavior | Preserve original text; canonical serving display policy must use approved source values | Before recipe/serving implementation |
| Pantry quantity model | Aggregate ingredient or multiple lots; unit list | Aggregate MVP row is simpler, but requires conversion-policy approval | Before pantry schema |
| Recipe-image scope | Confirm cover/gallery/step images and metadata | Defer single/multi-image schema until requirements are explicit | Before catalog media schema |
| Video/media workflow | Owned upload vs external URLs, formats, limits, captions and playback | Prefer provider-managed direct upload/playback with signed access if budget permits | Before video implementation |
| Upload lifecycle | API-mediated vs direct/resumable uploads, quotas and retention | Bounded API-mediated MVP for small files; direct resumable only if provider/UX is approved | Before upload implementation |
| Customer privacy/retention | Image expiry, account deletion/export, audit retention and jurisdiction | Define written retention/deletion policies and consent | Before public release |
| Dashboard metrics | Define metric names, definitions and time windows | Keep no unsupported aggregate until product requirements specify it | Before dashboard implementation |
| Cooking progress | Local or server-persisted cross-device progress | MVP can display ordered steps; persist progress only after product decision | Before cooking workflow |
| Favorites/offline PWA | Approve favorites, cache scope and offline mutation | Do not cache private API/admin data; leave favorites optional | Before PWA feature freeze |
| CI/GitHub workflow | Configure CI checks on pushes to `main`; block force pushes and branch deletion; verify GitHub ruleset/settings | Direct commits/pushes to `main` allowed (solo private project); no PR/reviewer requirement; automated CI checks on pushes to `main` required | Before implementation-stage GitHub/CI setup (separate authorization) |
| Availability/recovery | Numeric availability, RPO and RTO | Restore test mandatory; set targets only after hosting and budget | Before production sign-off |
| Acceptance matrix | Supported browsers/devices, accessibility, performance and UAT owner | Define measurable thresholds and UAT owner | Before release |

### Technical items that need evidence before implementation
- Confirm the private migrator credential remains configured for future migration runs.
- Keep `APP_KEY` private and local-hostname configuration aligned.
- Separate PostgreSQL test database/role only if integration tests require PostgreSQL-specific behavior.
- Exact host support for PostgreSQL 18/19 and PHP 8.5.
- Final API contract and OpenAPI/error/pagination examples.
- Final database schema only after quantity/workbook decisions.
- Customer/admin `.env` hostname alignment to `localhost`.
- Mail/email provider.
- Backup, restore and media lifecycle test plan.
- Dependency vulnerability baseline and CI Node/PHP versions.

## 6. Compatibility and risk findings

| Risk | Severity | Finding and mitigation |
|---|---|---|
| Migrator credential handling | Medium | The migrator password is intentionally absent from source and docs. It must remain in ignored `api/.env` and must not be copied or exposed. |
| Application key missing | Resolved | `APP_KEY` was generated locally and remains ignored. |
| PostgreSQL test isolation not separately verified | Medium | The current suite uses SQLite memory. Mitigation: create and verify a separate PostgreSQL test database/role only if integration tests require PostgreSQL-specific behavior. |
| Contract/schema gap | High | API and database designs are proposed, not frozen; quantity text cannot fit mandatory numeric-only fields. Mitigation: approve quantity-safe contract first. |
| Admin implementation absent | High | Admin has README only; no RBAC roles, MFA or UI exists. Mitigation: no admin development until role/session/media decisions are set. |
| GitHub Free disables rulesets on private repositories | Medium | The repository is now private, but ruleset access returns 403 and `main` is `protected=false`. CI remains active. Mitigation: upgrade the GitHub plan or use an approved alternative before relying on enforced force-push/branch-deletion protection. |
| Customer bundle size | Medium | Production build succeeded but main bundle is 807 kB / 249 kB gzip and triggers a Vite warning. Mitigation: route-level code splitting/lazy loading during frontend implementation. |
| Hosting cost/operations | Medium | Provider, region, budget and RPO/RTO are not approved. Mitigation: compare cost and recovery before infrastructure. |
| Origin/CSRF mismatch resolved | Low | Customer example, README and API fallback now use `localhost`; API/CORS/Sanctum already use `localhost`. Browser CSRF/session verification remains a later implementation check. |
| AI scope | Low in current scope | Mock recognition is safe; real provider integration could introduce privacy/cost/security obligations. Mitigation: keep disabled until a separate scope approval. |

## 7. Development readiness conclusion

**Current conclusion (supersedes the historical conclusion above):** Phase 3 planning decisions are recorded as approved, and the M1 foundation scope was authorized. The owner supplied M1 findings M1–M4 in the current conversation; their corrections are mapped to code/tests and verified locally. The next development milestone remains **not ready to begin**: the current tree is uncommitted and has not run on remote CI, customer email verification/password reset and admin session controls remain incomplete, and production controls require hosting decisions. Recipe content/import, recipe-domain implementation, admin implementation and production deployment remain gated.

The project is technically prepared at the review/documentation level, and the existing customer frontend passes build, lint and tests. The remaining setup items are:

- Configure the migrator password privately in ignored `api/.env` and verify migrations later using `pgsql_migrator`.
- Verify no PostgreSQL test database is needed for the current suite unless PostgreSQL-specific integration tests are later added.
- Verify GitHub branch protection and CI with authenticated owner/admin access.
- Complete exact provider, DNS, email/MFA and production setup during implementation.

The P3-03 through P3-15 owner decisions are approved. P3-04 connection and role facts are now verified. Configure the migrator password privately and later verify migration behavior under separate development authorization.

## 8. Consolidated owner decision sheet

P3-01 and P3-02 are already recorded. The following decisions consolidate the remaining unresolved technical choices in this report. Each approval is configuration/documentation approval only unless expressly stated; no implementation, infrastructure, package, credential or migration is authorized.

| ID | Recommended decision | Consequences if approved | Risk or limitation |
|---|---|---|---|
| P3-03 | Approve the exact observed runtime baseline as a compatibility target | Reproducible lock/CI planning can proceed; patch versions remain rechecked | Host/provider compatibility may require a change |
| P3-04 | PostgreSQL 18 application database and role are provisioned and Laravel-connected; role separation verified | Runtime role facts are verified: runtime lacks public CREATE, migrator has schema migration privileges | PostgreSQL test database isolation is not required for the current SQLite-memory suite |
| P3-05 | Use one owned root domain with separate app/admin/API subdomains; use localhost consistently locally | Removes origin ambiguity and enables cookie/CORS/Sanctum planning | Exact DNS names cannot be final until domain ownership is confirmed |
| P3-06 | Sanctum stateful cookies/CSRF, 30-minute customer idle/8-hour absolute and 15-minute admin idle/8-hour absolute sessions | Browser-auth and security baseline is actionable | Exact session parameters require browser, policy and threat-model confirmation |
| P3-07 | Super Admin, Content Admin and Support Admin roles; mandatory MFA and recovery codes | Least-privilege admin operations become implementable | MFA/provider and recovery process still require implementation selection |
| P3-08 | Email verification/reset, suspension/reactivation, export and 30-day deletion grace | Customer lifecycle is operationally complete without destructive defaults | Email provider and jurisdiction/privacy review remain release gates |
| P3-09 | Authenticated MVP recommendations, aggregate pantry, presence/missing labels and unit-aware sufficiency | Recommendations avoid false quantity claims | Ranking thresholds and exclusions remain configurable |
| P3-10 | Preserve source quantity text and add parsed fields only when evidence supports them | DATA-11 is enforced and ranges/free-text remain auditable | Scaled quantities remain unavailable for unresolved items |
| P3-11 | One recipe cover/optional gallery, R2 originals, Stream owned videos, 24-hour private customer upload retention | Clear public/private media lifecycle | Upload limits, alt text and thumbnails need implementation configuration |
| P3-12 | Approve `/api/v1` contract principles and quantity-safe conceptual database design | Migrations/API implementation can proceed only after separate development authorization | No migration, schema or workbook import is approved |
| P3-13 | Direct commits/pushes to `main` allowed (solo private project); no PR/reviewer requirement; CI checks required on pushes to `main`; force pushes and branch deletion blocked | Workflow matches owner decision while preserving basic repository safety controls | GitHub protection/CI not configured yet; authenticated verification blocked; implementation authorization separate |
| P3-14 | WCAG 2.2 AA, evergreen browser matrix and stated performance targets | Release quality becomes measurable | Final browser/device UAT still requires owner sign-off |
| P3-15 | Encrypted daily/PITR backup capability, RPO 24 h, RTO 4 h, monthly restore tests and layered test suite | Recoverability and release evidence become measurable | Final provider capabilities and cost must be verified |

**No item in this report authorizes implementation.**
