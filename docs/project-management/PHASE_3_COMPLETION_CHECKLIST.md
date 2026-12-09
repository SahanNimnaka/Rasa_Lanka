# RasaLanka 2.0 — Phase 3 Completion Checklist

**Status:** **PHASE 3 PLANNING DECISIONS APPROVED 2026-12-09 — M1 DELIVERED; STEP 2 LOCALLY IMPLEMENTED; OWNER REVIEW PENDING**
**Date:** 2026-12-09
**Primary report:** [`PHASE_3_TECHNICAL_READINESS_REPORT.md`](PHASE_3_TECHNICAL_READINESS_REPORT.md)

## Architecture and product boundaries

- [x] P3-01 approved provisional technology baseline recorded.
- [x] P3-02 hosting topology recorded: Cloudflare Pages + Render Singapore + R2 + Stream.
- [x] Separate customer PWA and admin SPA over one Laravel API finalized as target architecture.
- [x] `/api/v1` REST direction and common error/pagination requirements recorded.
- [x] Fixed six-category scope and one-main-category-per-recipe rule preserved.
- [x] Public recipe media/private temporary customer upload boundary preserved.
- [x] Recognition remains mock/manual with no AI model or provider integration.
- [x] DATA-11 source quantity wording preservation preserved; Step 2 implements an empty quantity-safe schema without importing data.

## Environment verification

- [x] Node 24.23.0 and npm 11.21.3 verified.
- [x] PHP 8.5.13 and Composer 2.11.3 verified.
- [x] Laravel 13.45.0 and Sanctum 4.5.0 verified.
- [x] Composer non-development platform requirements passed.
- [x] PostgreSQL services and installed binaries verified: 18.7 and 19.0.
- [x] Credentialed RasaLanka database/role/`server_version` verification completed.
- [x] PostgreSQL 18.7 confirmed as the selected local database target.
- [x] `rasalanka_app` public-schema CREATE revoked and separate `rasalanka_migrator` role verified.
- [x] Generate `api/.env APP_KEY` privately before real session/cookie/encryption use.
- [ ] Decide and, if needed, verify a separate PostgreSQL test database/role for integration tests.
- [x] Align customer `.env` origin with approved `localhost` policy.

## Customer frontend

- [x] Existing customer dependency tree resolved.
- [x] Production build passed.
- [x] ESLint passed.
- [x] 40 test files / 218 tests passed.
- [x] Bundle-size warning recorded for later code-splitting.
- [x] Supported browser/device matrix and accessibility target recorded under P3-14 (UAT execution remains pending).

## Laravel API

- [x] Laravel route inventory reviewed.
- [x] Versioned customer authentication route inventory verified.
- [x] Baseline framework/Sanctum migrations inventory verified.
- [x] RasaLanka Step 2 domain migrations/schema implemented and applied to PostgreSQL 18.7; recipe tables remain empty.
- [x] API response/error/pagination principles and OpenAPI foundation recorded; recipe API behavior remains unimplemented.
- [ ] Contract and authorization tests approved for implementation.

## Authentication and authorization

- [x] Sanctum stateful cookie/CSRF direction recorded.
- [x] Server-side policies/RBAC direction recorded.
- [x] Customer email verification/password reset requirement preserved.
- [x] Mandatory admin MFA direction preserved.
- [x] Localhost and stateful Sanctum/CSRF direction approved; production origins remain deferred until deployment-domain selection.
- [ ] Admin named roles and action matrix approved.
- [x] P3-06 customer/admin idle/absolute session targets and P3-08 lifecycle policy approved; admin session/recovery and customer lifecycle implementation remain pending.

## Database and data handling

- [x] PostgreSQL as source of truth documented.
- [x] Conceptual entities and relationships reviewed.
- [x] Quantity-safe source-preservation requirement documented.
- [x] Existing Phase 2 workbook limitations documented.
- [ ] Final quantity/serving/range schema and display policy approved.
- [ ] Recipe/catalog import mapping and source authorization approved.
- [ ] Final migration strategy and rollback policy approved.
- [ ] Application database/test database provisioning approved.

## Media and recognition

- [x] Recognition remains mock/manual.
- [x] Public recipe media/private temporary customer upload separation recorded.
- [ ] Recipe-image scope and metadata approved.
- [ ] Video source, formats, limits, subtitles, thumbnail and delivery policy approved.
- [ ] Upload workflow and direct/resumable/bounded strategy approved.
- [x] P3-11 private temporary customer images with 24-hour expiry approved; consent and deletion implementation remain pending.

## Security and operations

- [x] Security requirement baseline reviewed.
- [x] Secrets, CSP/security headers, upload, RBAC and audit controls documented.
- [x] Hosting topology approved: Cloudflare Pages + Render Singapore + R2 + Stream.
- [ ] Final region, budget/cost limits and provider compatibility approved.
- [ ] RPO/RTO, backup retention and restore test approved.
- [ ] Monitoring, alerts, incident ownership and rollback approved.
- [ ] Privacy/legal obligations and data protection responsibility approved.
- [ ] Dependency vulnerability and secret-scanning CI checks approved.

## Git and delivery

- [x] Existing worktree state preserved.
- [x] No commit, push or staged change occurred.
- [x] Current `main` and `origin` state reviewed.
- [x] Authenticated GitHub protection status verified on 2026-12-09 (ruleset `protect-main`, id `29084104`, active with `deletion,non_fast_forward`, 0 bypass while public).
- [x] Repository changed to private under the M1 authorization; GitHub Free then disabled ruleset access and `main` now reports `protected=false`. Enforced protection is deferred until a plan upgrade or approved alternative.
- [x] CI workflow configured at `.github/workflows/ci.yml`; first run #48251458673 passed for both API and customer jobs.
- [x] Supplied M1 findings M1–M4 mapped to code/tests and locally verified; owner review/delivery remains pending.
- [x] M1 foundation implemented locally and local checks pass; no commit/push performed.
- [ ] Deployment environment separation approved.

## Development readiness decision

| Gate | Status |
|---|---|
| Technical planning documentation | **Approved in principle; implementation decisions and release evidence remain** |
| Existing customer frontend compatible | **Passed** |
| Laravel scaffold compatible | **Passed** |
| PostgreSQL installation verified | **Passed** |
| PostgreSQL application database/role verified | **Passed**; runtime/migrator separation complete |
| Laravel test isolation | **Passed with SQLite memory**; PostgreSQL integration test database not required yet |
| API/database contract approved | **Step 2 schema implemented; endpoint contracts, data mapping and recipe import remain gated** |
| Hosting/security/operations approved | **Partially passed**; provider cost/DNS/operations details remain |
| Git/CI workflow approved | **Owner decision recorded 2026-12-09 (P3-13):** direct commits/pushes to `main` allowed for solo private project; no PR/reviewer requirement; CI checks required on pushes to `main`; force pushes and branch deletion must be blocked. Repository is private and CI is active with a successful first run. GitHub Free disables rulesets on private repositories, so enforced protection is deferred. |
| Separate owner development authorization | **M1 delivered and CI-verified; Step 2 explicitly authorized and locally implemented.** Step 2 owner review remains pending; Step 3, recipe import, admin implementation and production work are not authorized. |

## Final owner approval required

Step 2 owner review is required before Step 3. This checklist does not authorize implementation beyond the already scoped M1 and Step 2 work.

Before implementation work, the approved setup should include:

1. Review [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md) and the current uncommitted Step 2 worktree before deciding whether to authorize Step 3.
2. Select an affordable GitHub protection alternative or plan upgrade if enforced force-push/branch-deletion controls are required.
3. Before later milestones, approve the remaining permission matrix and assign email/MFA/recovery services, production domains/budget, privacy/legal responsibility, and any Phase 2 expert/correction/import approvals at their stated gates.

## Consolidated Phase 3 decision status

| ID | Status |
|---|---|
| P3-01 | Approved 2026-12-09 |
| P3-02 | Approved 2026-12-09 |
| P3-03 | Approved 2026-12-09 |
| P3-04 | Verified 2026-12-09; migrator credential and migration execution remain deferred |
| P3-05 | Approved 2026-12-09 |
| P3-06 | Approved 2026-12-09 |
| P3-07 | Approved 2026-12-09 |
| P3-08 | Approved 2026-12-09 |
| P3-09 | Approved 2026-12-09 |
| P3-10 | Approved 2026-12-09 |
| P3-11 | Approved 2026-12-09 |
| P3-12 | Approved 2026-12-09 |
| P3-13 | Approved 2026-12-09 |
| P3-14 | Approved 2026-12-09 |
| P3-15 | Approved 2026-12-09 |

Development may not begin until Phase 3 is formally approved and a separate implementation authorization is recorded.
