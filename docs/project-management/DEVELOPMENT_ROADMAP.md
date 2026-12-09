# RasaLanka 2.0 — Development Roadmap

**Status:** Proposed sequence; estimates, staffing, milestones, and release dates are not inferred.

> **Current-scope correction (2026-12-08):** Exactly six customer-facing categories are approved: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit. Older eight-category statements below are superseded. Repository/environment implementation status is tracked in [BACKGROUND_SETUP_STATUS_REPORT.md](BACKGROUND_SETUP_STATUS_REPORT.md); older empty-repository statements are historical.

## Gate 0 — Inputs and decisions

- The ten available workbooks have been inspected; resolve the master/category source-of-truth choice and row-level identity mapping.
- Obtain owner approval for source authorization, publication rights, quantity/yield corrections, and the import exception report. The fixed six-category taxonomy, one-main-category-per-recipe rule, and admin display-edit limits are recorded.
- Apply recorded owner directions: provisional stack and two frontends/one API; local `localhost`; mandatory admin MFA; email verification/password reset; and temporary private customer uploads separate from approved public recipe media. Exact production domains, hosting, session policies, media access/retention, and backup targets remain deferred to their stated gates.
- Approve the technology matrix and exact stable versions at implementation time.

P3-01 and P3-02 are owner-approved planning decisions. The exact runtime patch set, provider compatibility, production origins, database credentials, release workflow and infrastructure remain pre-implementation approvals. No implementation may begin until the consolidated owner decision sheet is resolved and a separate development authorization is given.
- Repository exists: local `main` and public GitHub default `main` point to commit `0d035151b8801c86a6f255c3395b15823f547614`; local worktree has preserved dirty/untracked changes. Git workflow owner decision recorded 2026-12-09 (P1-14/P3-13): private single-developer project; direct commits/pushes to `main` allowed; PRs not required; mandatory reviewer approval not required; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. GitHub currently reports `main` unprotected (no required checks) and settings are not changed by this record.

**Exit:** signed-off requirements, source-data mapping, architecture decisions, populated Git remote/local clone, and a testable development environment plan.

## Gate 1 — Foundations

- Review the existing customer app, Laravel scaffold, documentation and repository layout against the approved architecture before adding or changing implementation.
- Configure runtime/toolchain and reproducible lockfiles; add CI for formatting, lint, type-check, tests, and builds.
- Define `/api/v1` error/pagination contract, auth/session origins, roles/permissions, baseline logging and secrets handling.
- Build initial schema design and migration review only after approval; configure PostgreSQL and isolated test setup.
- Add health checks, environments, migration/release procedure, backup/restore proof.

**Exit:** empty vertical slice deploys to staging; CI passes; auth and API contracts tested.

## Gate 2 — Content foundation and admin

- Implement RBAC and secure admin login; seed only approved roles/permissions/categories/reference units.
- Build dashboard with agreed metric definitions.
- Implement customer management under approved actions/permissions.
- Implement recipe, ingredient, category CRUD and publication lifecycle.
- Implement multiple video records per recipe; metadata/order/publish/unpublish/replace/delete; safe media storage and playback.
- Import workbook content only after source mapping approval; produce row-level import validation/error report.

**Exit:** authorized admins manage a validated catalog; multiple videos per recipe persist, order, publish, and play; public endpoints expose only published content.

## Gate 3 — Customer API and PWA

- Implement registration/login/logout/profile and account recovery if approved.
- Build pantry add/edit/remove and quantities.
- Implement mock/manual recognition endpoint and UI behind a stable future provider boundary; accept no AI model dependency.
- Implement catalog, search/categories, recipe detail, recommendations, missing ingredients, serving selection/scaling, and cooking steps.
- Add PWA install behavior, mobile camera/file fallback, conservative caching and offline messaging.

**Exit:** customer journeys work end-to-end on supported mobile/desktop browsers; private data and admin APIs are protected.

## Gate 4 — Quality and acceptance

- Frontend unit/component and Laravel unit/feature tests for validation, access control, ownership, calculations, catalog lifecycle, and uploads.
- End-to-end tests for registration/login/logout, pantry edits, recommendation/missing ingredient display, serving scaling, admin CRUD/RBAC, multiple video management, and playback.
- Negative tests: customer cannot use admin APIs; users cannot read/update another user's pantry/profile; unpublished content is absent; invalid/oversized media rejected; forged roles ignored.
- Accessibility, mobile viewport/browser, security headers, dependency audit, upload abuse, and performance checks.
- Verify database backup restore and media orphan cleanup; run UAT against the approved workbook-derived dataset.

**Exit:** acceptance criteria and agreed performance/security gates pass; defects triaged; release approved.

## Gate 5 — Production deployment and operation

- Provision approved hosting, private DB, object storage/CDN, TLS/domains, secrets, monitoring, and backup policies.
- Deploy via reviewed CI/CD with environment separation, migrations, health checks, rollback/forward-fix plan, and restricted access.
- Verify live login/roles, uploads, video playback/range requests, PWA install, monitoring, alerting, backup restore, and incident contacts.
- Document operating procedures and support ownership.

**Exit:** production readiness checklist signed and production smoke tests pass.

## Milestone validation and Git discipline

The brief requires each completed validated milestone to be committed and pushed. The repository is already initialized; local and remote `main` currently match. Git workflow owner decision recorded 2026-12-09 (P1-14/P3-13): direct commits/pushes to `main` allowed for this private single-developer project; no PR/reviewer requirement; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. No commit or push is part of the current background setup, and no milestone should be claimed pushed unless later confirmed on GitHub.

## Explicitly out of scope now

- Ingredient-recognition model training, dataset generation, model deployment, or live model-provider integration.
- Superseded taxonomy statement: the current approved categories are exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit; Rice/Fish are not categories absent a new requirement. Recipe import still requires source reconciliation and row-level mapping approval.
- Unprovided or invented recipes.

## Review additions — approval gates and scope consistency

The roadmap's sequence is reasonable, but its exits are not yet measurable enough to substantiate “100% complete.” Before implementation approval:

- Adopt a requirements traceability checklist mapping each confirmed customer/admin requirement to UI flow, API operation, persistence, authorization rule, automated test, and acceptance evidence.
- Preserve the recorded one-main-category-per-recipe rule; decide any still-open recipe-image scope before schema design. Map every workbook row and unresolved source value before import.
- Treat user ingredient images and recipe catalog images as separate media types with separate privacy/retention/access rules.
- Split media delivery from application compute in the deployment plan. Test upload finalization, signed/public playback, byte/range behavior, replacement, delete cleanup, and mobile-network behavior.
- Define actual release acceptance thresholds for accessibility, browser matrix, API/error behavior, performance, backup recovery, storage quotas, and budget. Do not use a feature-count or code-coverage percentage as the only release criterion.
- The customer recipe browsing and pantry-dependent recommendation access model, admin user actions, and dashboard metric definitions must be agreed before their endpoint/UI milestones.
- Add admin recipe-image handling if recipe images are confirmed; add admin user status actions only when explicitly permitted. Do not silently expand customer-facing features such as favorites, saved progress, or multilingual UI.
- AI remains mock/manual in the present baseline. If “integrate at the final stage” means a real provider, that needs a distinct owner-approved scope, privacy/security review, provider choice, acceptance criteria, budget, and new roadmap milestone. It is not part of this current background review.

### Recommended order of milestone approvals

1. **Inputs/decisions:** workbook audit completed; authoritative sources, category taxonomy, source mappings, content rights, requirements, and architecture choices approved.
2. **Foundation design:** repo, runtime, hosting, auth origins, RBAC roles, storage contracts, API schema, DB design approved.
3. **Admin/catalog:** validated catalog and media lifecycle; public visibility rules tested.
4. **Customer:** account/profile, pantry, mock/manual flow, recommendation policy, serving calculation, cooking UI.
5. **Hardening/release:** measurable tests, accessibility/security/performance, backups/restore, production cost and operations approval.

No phase starts solely because the preceding phase's documentation exists; wait for explicit implementation approval as requested.
