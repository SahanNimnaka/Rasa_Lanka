# RasaLanka 2.0 — Development Roadmap

**Status:** Three-phase roadmap reconciled to current repository evidence and owner-approved decisions. No estimates or dates are inferred.
**Last verified:** 2026-12-09

> **Current gate:** M1 foundation code and documentation are present locally and uncommitted. The owner supplied findings M1–M4 in the current conversation; the logout, missing Origin/Referer, bearer-token and OpenAPI-contract findings have been mapped to code/tests and verified locally. Owner review and explicit authorization are still required before delivery or the next milestone.

## Phase 1 — Project foundation and requirements

**Status: Owner-approved complete for its recorded scope (2026-12-09).**

Completed deliverables:

- Project scope, actors, customer/admin requirements, and six-category taxonomy documented.
- Owner decision records P1-01 through P1-16 reconciled; DATA-11 preserves original quantity/unit wording and source references.
- Separate customer/admin frontends sharing one Laravel API recorded as the approved architecture direction.
- Product and technical questions are classified by their implementation/release gate rather than treated as implied approval.

Acceptance evidence: [Phase 1 completion report](PHASE_1_COMPLETION_REPORT.md), [decision register](DECISION_REGISTER.md), and [functional requirements](../requirements/FUNCTIONAL_REQUIREMENTS.md).

## Phase 2 — Recipe data preparation

**Status: Bounded existing-dataset preservation and structural-validation scope approved (2026-12-09); recipe content is not release-, expert-, nutrition-, schema-, or import-ready.**

Completed within the approved bounded scope:

- Preserved the authoritative workbook unchanged at SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`.
- Re-verified the 47 active recipes and 744 ingredient rows; preserved the separate v4 review workbook.
- Completed the Phase 2 evidence, owner-disposition, source-recapture, structural-validation, issue and correction registers.
- Recorded that 0 of 47 recipes are approved, no correction was applied, and the 11 CHI-004 v3 values remain separate from the authoritative master.
- Prepared a quantity-safe data dictionary and source-to-database mapping proposal; this is not schema approval or import authorization.

Remaining gates before any recipe release or import:

1. A named Sri Lankan recipe expert answers R-1…R-11 and R-13 (R-12 is not required); a named qualified nutrition reviewer answers N-1…N-3.
2. The owner reviews the expert evidence and explicitly authorizes any correction batches; changes, if authorized, go only into a new versioned workbook followed by validation.
3. The owner resolves content rights/attribution, the Dhal-to-Parippu display mapping after R-13, CHI-004 handling, source identity crosswalks, and remaining issue dispositions.
4. The owner separately authorizes quantity/schema and import design after evidence gates close. No recipe import, recipe-domain migration, seed, or application work is included in this roadmap's background phase.

Acceptance evidence: [Phase 2 final completion report](../../data/recipes/reports/PHASE_2_FINAL_COMPLETION_REPORT.md), [final validation report](../../data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md), [recipe validation inventory](../../data/recipes/reports/APPROVED_RECIPE_INVENTORY.md), and [data dictionary/mapping proposal](../database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md).

## Phase 3 — Technical finalization, M1 foundation, and authorized development

**Status: Technical planning decisions P3-01 through P3-15 are recorded as owner-approved; M1 delivery/review remains open; work beyond M1 is not authorized by this report.**

### Approved planning baseline

- **Stack:** React 19/TypeScript/Vite 8/Tailwind 4; Laravel 13/PHP 8.5/Sanctum; PostgreSQL 18; Node 24.
- **Topology:** Cloudflare Pages for customer/admin frontends; Render Singapore for Laravel and managed PostgreSQL; Cloudflare R2 for image/object storage; Cloudflare Stream for video.
- **Application shape:** separate customer/admin frontends over one Laravel API, PostgreSQL as structured-data source of truth.
- **Auth and security direction:** Sanctum stateful sessions and CSRF; 30-minute customer and 15-minute admin idle limits, 8-hour absolute limits; admin MFA and named least-privilege roles; customer email verification/reset.
- **Customer/media direction:** authenticated MVP recommendations, quantity-safe source preservation, public approved recipe media, private temporary customer images with 24-hour expiry.
- **Operations/testing targets:** WCAG 2.2 AA, approved browser/device acceptance matrix, RPO 24 hours, RTO 4 hours, daily logical/encrypted provider backups where available, monthly restore tests, and quarterly media/orphan review.
- **Repository workflow:** direct commits/pushes to `main` are allowed; PR/reviewer approval is not required; CI runs on pushes; force-push and branch deletion should be blocked. Current GitHub plan/repository visibility prevents enforced repository rulesets; no alternative has been authorized.

Exact provider compatibility, spend limits, DNS names, secrets, email/MFA services, and deploy-time configuration remain implementation gates. No production service or infrastructure has been provisioned.

### M1 — Authorized foundation slice

**Scope:** API envelope and OpenAPI foundation; customer registration/login/logout/current-user with first-party Sanctum sessions; framework/Sanctum baseline migrations plus customer role; customer auth client integration; CI setup. No recipe-domain implementation, admin app, AI provider/model, import, or production infrastructure.

**Current evidence:** local Laravel suite 30 tests/176 assertions; Pint and Composer validation passed. Customer lint passed, 40 test files/218 tests passed, and production build passed with a pre-existing ~808 kB main-chunk warning. OpenAPI YAML parsed; all 73 internal references resolve; all 13 operations have unique IDs and responses; 9 implemented versioned API routes match, with the CSRF route separate and 3 catalog paths contract-only. GitHub Actions has one successful run on committed baseline `1c27c271cb57823b2663c94998aa4e83007af3a5`; it has not run on the current uncommitted tree.

**Outstanding M1 acceptance criteria:**

1. Owner reviews the M1 finding-to-fix mapping and local working tree.
2. The four M1 findings are addressed and locally verified; maintain regression coverage and run remote CI on the reviewed tree only after owner authorizes delivery.
3. Resolve remaining auth conformance gaps before public release: email verification/password reset are not implemented and registration currently authenticates before verification. Customer idle expiry is configured to 30 minutes and the 8-hour absolute limit is enforced on current-user routes; production/browser behavior still requires verification.
4. Owner explicitly authorizes M1 delivery and any next milestone. No commit/push is authorized by this roadmap.

### Remaining Phase 3 work after M1 is closed and separately authorized

The following work is ordered by dependency, not approved for start:

| Workstream | Dependencies | Deliverables | Acceptance evidence / approval gate |
|---|---|---|---|
| Customer account lifecycle | Select email provider; implement approved session limits and verification/reset; privacy/account policies | Verified registration, reset, revocation, suspension/deletion/export flows | Negative auth/security tests, email delivery checks, owner approval before release |
| API/database contract | Phase 2 expert and owner data gates; quantity-safe design and P3-12 principles | Reviewed OpenAPI schemas, domain schema/migrations/rollback plan | Contract and schema review; no recipe import until separate authorization |
| Admin security and application | Exact action/permission matrix; MFA/recovery operator and process | Admin app/auth, roles/policies, audited customer/content operations | MFA, RBAC, cross-role denial, recovery and audit tests; owner authorization |
| Recipe catalog and content operations | Approved source mapping, correction scope, publication rights, schema/import authorization | Admin-managed recipes/ingredients/categories/media lifecycle and reviewed import | Row-level reconciliation, approved inventory, import exception report, no unapproved rows |
| Customer product journeys | Approved source values, pantry/recommendation/access policies | Pantry, catalog, mock/manual recognition, recommendations, serving presentation, cooking flow | Unit-aware quantity behavior, ownership/negative tests, customer UAT |
| Media, notifications, and privacy | Email/media provider compatibility, consent, format/size limits, retention/deletion rules | Provider-backed email/media lifecycle and cleanup | Upload abuse/security tests, 24-hour customer-image deletion, published-media access checks |
| Hosting, CI/CD, and recovery | Owner confirms budget, service compatibility, domain ownership, GitHub protection alternative | Separate local/test/staging/prod configuration, reviewed deploy/migration/rollback, monitoring/backups | Provider-cost approval, secrets review, restore test meeting P3-15, controlled deployment approval |
| Release quality and acceptance | Browser/device matrix and operational/legal owner assignments | Accessibility, security, performance, E2E and UAT evidence | WCAG 2.2 AA and approved P3-14 targets; owner sign-off before production |

No phase or milestone may be considered complete from documentation alone. Actual implementation, tests, operational evidence, and owner acceptance are required.

## Scope exclusions and stop rule

- Do not begin work beyond the authorized M1 scope before the owner reviews this report and explicitly authorizes the next milestone.
- Do not modify the authoritative recipe workbook, create recipe-domain tables, write import code/data, build the admin application, train/integrate AI, provision production services, stage, commit, or push.
- Keep estimates and delivery dates unset until staffing, budget, approvals, and dependencies are known.
