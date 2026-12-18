# RasaLanka 2.0 — Development Roadmap

**Status:** Three-phase roadmap reconciled to current repository evidence and owner-approved decisions. M1 is delivered; Step 2 database implementation is locally complete and awaits owner review. P4-06 adds a proposed Flutter mobile-app track (M0–M6); it is not authorized and no mobile work has started. No estimates or dates are inferred.
**Last verified:** 2026-12-14

> **Current gate:** M1 is committed and CI-verified on `main` (`bef449b98d0f0c312af47982dae31ff8a4b3dbe2`). Step 2 was separately authorized and its additive schema is applied to PostgreSQL 18.7; focused database tests pass and all recipe tables are empty. Step 2 changes remain local and uncommitted. Stop for owner review; do not begin Step 3 without separate explicit authorization. The Flutter app is a documented, owner-approved direction (P4-06), not an implementation authorization: do not scaffold `apps/mobile/`, add Flutter/Dart packages, or start M0–M6 without a separate explicit authorization.

## Phase 1 — Project foundation and requirements

**Status: Owner-approved complete for its recorded scope (2026-12-09).**

Completed deliverables:

- Project scope, actors, customer/admin requirements, and six-category taxonomy documented.
- Owner decision records P1-01 through P1-16 reconciled; DATA-11 preserves original quantity/unit wording and source references.
- Separate customer/admin frontends sharing one Laravel API recorded as the approved architecture direction.
- Product and technical questions are classified by their implementation/release gate rather than treated as implied approval.

Acceptance evidence: [Phase 1 completion report](PHASE_1_COMPLETION_REPORT.md), [decision register](DECISION_REGISTER.md), and [functional requirements](../requirements/FUNCTIONAL_REQUIREMENTS.md).

## Phase 2 — Recipe data preparation

**Status: Bounded existing-dataset preservation and structural-validation scope approved (2026-12-09); recipe content remains not release-, expert-, nutrition-, or import-ready. The empty database schema was authorized separately under Step 2.**

Completed within the approved bounded scope:

- Preserved the authoritative workbook unchanged at SHA-256 `8c563c75cf6ad11d06607405f7689d3863ae12631d5133b5f34538cc131d6ff4`.
- Re-verified the 47 active recipes and 744 ingredient rows; preserved the separate v4 review workbook.
- Completed the Phase 2 evidence, owner-disposition, source-recapture, structural-validation, issue and correction registers.
- Recorded that 0 of 47 recipes are approved, no correction was applied, and the 11 CHI-004 v3 values remain separate from the authoritative master.
- Prepared a quantity-safe data dictionary and source-to-database mapping. Step 2 implements an empty schema only; it is not source mapping, correction, or import authorization.

Remaining gates before any recipe release or import:

1. A named Sri Lankan recipe expert answers R-1…R-11 and R-13 (R-12 is not required); a named qualified nutrition reviewer answers N-1…N-3.
2. The owner reviews the expert evidence and explicitly authorizes any correction batches; changes, if authorized, go only into a new versioned workbook followed by validation.
3. The owner resolves content rights/attribution, the Dhal-to-Parippu display mapping after R-13, CHI-004 handling, source identity crosswalks, and remaining issue dispositions.
4. Recipe data import/correction/publication still requires the evidence gates and separate owner authorization. Step 2's six category and four role reference rows are not recipe seeds.

Acceptance evidence: [Phase 2 final completion report](../../data/recipes/reports/PHASE_2_FINAL_COMPLETION_REPORT.md), [final validation report](../../data/recipes/reports/FINAL_RECIPE_DATA_VALIDATION_REPORT.md), [recipe validation inventory](../../data/recipes/reports/APPROVED_RECIPE_INVENTORY.md), and [data dictionary/mapping proposal](../database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md).

## Phase 3 — Technical finalization, M1 foundation, and authorized development

**Status: Technical planning decisions P3-01 through P3-15 are recorded as owner-approved. M1 is delivered; Step 2 is locally implemented and awaiting owner review. Step 3 is not authorized.**

### Approved planning baseline

- **Stack:** React 19/TypeScript/Vite 8/Tailwind 4; Laravel 13/PHP 8.5/Sanctum; PostgreSQL 18; Node 24. Flutter/Dart is added for the proposed customer mobile app; no Flutter version or package is pinned yet.
- **Topology:** Vercel for the two React web clients; SnapDeploy Free (Option B) for Laravel; Supabase Free PostgreSQL and Supabase Storage; Brevo email. Cloudflare Pages/Render/R2/Stream remain the earlier P3-02 planning record.
- **Application shape:** separate customer-web, customer-mobile, and admin frontends over one Laravel API, PostgreSQL as structured-data source of truth.
- **Auth and security direction:** Sanctum stateful sessions and CSRF for the React web clients; a separate Sanctum personal-access-token/Bearer flow for the Flutter app, with token issuance, expiry, revocation, logout, and secure Android Keystore/iOS Keychain storage to be designed; 30-minute customer and 15-minute admin idle limits, 8-hour absolute limits; admin MFA and named least-privilege roles; customer email verification/reset.
- **Customer/media direction:** authenticated MVP recommendations, quantity-safe source preservation, public approved recipe media, private temporary customer images with 24-hour expiry.
- **Operations/testing targets:** WCAG 2.2 AA, approved browser/device acceptance matrix, RPO 24 hours, RTO 4 hours, daily logical/encrypted provider backups where available, monthly restore tests, and quarterly media/orphan review.
- **Repository workflow:** direct commits/pushes to `main` are allowed; PR/reviewer approval is not required; CI runs on pushes; force-push and branch deletion should be blocked. Current GitHub plan/repository visibility prevents enforced repository rulesets; no alternative has been authorized.

Exact provider compatibility, spend limits, DNS names, secrets, email/MFA services, and deploy-time configuration remain implementation gates. No production service or infrastructure has been provisioned.

### M1 — Customer authentication foundation

**Status: Completed, committed, pushed, and CI-verified.** Commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; GitHub Actions run #48277922067 passed for the API and customer frontend.

M1 implements the customer session-auth foundation and corrected the four independent review findings. See [M1_COMPLETION_REPORT.md](M1_COMPLETION_REPORT.md) for its full file/test/security evidence.

**Remaining before public release (not a reason to overstate M1 scope):**

1. Implement and verify customer email verification/password reset and account lifecycle.
2. Verify production cookie, CORS/CSRF, rate-limit and session policies after exact domains/provider configuration.
3. Keep admin authentication and its MFA/recovery policy behind the remaining operational gates.

### Step 2 — Database implementation

**Status: Locally implemented and applied to PostgreSQL 18.7; owner review pending.** Three migrations create 13 tables, fixed role/category reference rows, Eloquent relationships, data-integrity constraints, and rollback guards. The database contains no imported recipe content. See [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md).

**Verification:** 13 focused database tests/45 assertions pass; full backend suite, Pint, and Composer validation results are recorded in the Step 2 report. PostgreSQL runtime/migrator separation is preserved. No Step 2 files were staged, committed, or pushed, and no CI run has been triggered for them.

### Flutter customer app milestones (proposed, not authorized)

P4-06 records the mobile app as an owner-approved direction. These milestones are planning only. None is authorized, no work has started, and no `apps/mobile/` directory or Flutter dependency exists. Each milestone requires separate explicit authorization and must preserve the existing React/admin milestones and their gates.

| Milestone | Scope | Exit evidence (required, not yet produced) |
|---|---|---|
| **M0 — Mobile architecture and requirements** | Confirm platform targets (Android/iOS), supported OS versions, device/accessibility matrix, feature parity with C-01–C-14, navigation map, state-management/navigation/HTTP/secure-storage package decisions, API client strategy, token-lifecycle requirements, environment/flavor strategy, release and store plan. | Reviewed mobile architecture/requirements record, owner approval, and an updated OpenAPI/token design brief; no code. |
| **M1 — Foundation and design system** | Scaffold `apps/mobile/` under the agreed structure; app shell, theming/design tokens, routing, environment configuration, API client skeleton, error/envelope handling, CI lint/test/build, and a component catalogue. | Builds on Android and iOS, unit/widget tests, lint/format checks, and a reviewed foundation demo. |
| **M2 — Authentication and profile** | Registration, login, logout, session/token persistence, secure token storage, expiry/revocation handling, profile read/update, email-verification/password-reset hand-off if approved, and error/empty states. | Auth and negative tests, secure-storage verification, revocation/logout tests, and a server-side authorization check that mobile cannot escalate. |
| **M3 — Ingredients and mock recognition** | Native camera/gallery capture, upload, candidate confirmation, manual ingredient selection/editing/quantity, pantry synchronization, and clear mock/manual labeling. | Upload/permission/error tests, retention behavior, ownership tests, and confirmation that no unapproved AI work occurred. |
| **M4 — Serving calculations and recommendations** | Serving selection, the approved P4-01 age-group estimate behavior, recommendation requests, included/missing ingredient display, and quantity-preservation rules. | Calculation/display tests for numeric, range, to-taste/as-needed, whole-aromatic, and unsupported-serving cases; recommendation contract tests. |
| **M5 — Recipe details, videos, and cooking** | Search and six-category browsing, recipe detail with quantities, multiple published videos, playable media, ordered step-by-step cooking, and app lifecycle/media error handling. | Published/unpublished visibility tests, video playback tests, deep-link/navigation tests, accessibility checks, and offline/error behavior. |
| **M6 — Integration, parity, and release** | End-to-end integration against the shared API, cross-platform acceptance, performance/accessibility/security review, crash reporting, signing, store metadata, staged release, and parity sign-off. | Android/iOS acceptance matrix, regression suite, security/privacy review, store-ready builds, owner UAT, and an explicit release decision. |

Cross-platform acceptance testing must cover both customer platforms, not only Flutter: the same critical journeys, the same six categories, the same quantity/estimate rules, and the same API errors should be verified on React web and Flutter. Automated contract tests should run against the shared `/api/v1` contract. Mobile release is through Android/iOS channels; Vercel hosts only the React web clients.

### Remaining Phase 3 work after Step 2 review and separate authorization

The following work is ordered by dependency, not authorized by this roadmap:

| Workstream | Dependencies | Deliverables | Acceptance evidence / approval gate |
|---|---|---|---|
| Customer account lifecycle | Select email provider; implement approved session limits and verification/reset; privacy/account policies | Verified registration, reset, revocation, suspension/deletion/export flows | Negative auth/security tests, email delivery checks, owner approval before release |
| API/domain implementation | Step 2 review; endpoint/resource contract and data ownership gates | Reviewed OpenAPI schemas, controllers, authorization and service boundaries | Contract tests, policy tests, and explicit owner authorization |
| Admin security and application | Exact action/permission matrix; MFA factor/recovery operator and process | Admin app/auth, role policies, audited customer/content operations | MFA, RBAC, cross-role denial, recovery and audit tests; separate authorization |
| Recipe catalog and content operations | Expert/nutrition review as applicable, approved source mapping, corrections, publication rights, and separate import authorization | Admin-managed recipes/ingredients/categories/media lifecycle and reviewed import | Row-level reconciliation, approved inventory, import exception report, no unapproved rows |
| Customer product journeys | Approved source values, pantry/recommendation/access policies | Pantry, catalog, mock/manual recognition, recommendations, serving presentation, cooking flow | Unit-aware quantity behavior, ownership/negative tests, customer UAT |
| Flutter customer app (M0–M6) | Explicit mobile authorization after P4-06; API token-lifecycle design; store/release decisions | Android/iOS app with C-01–C-14 parity, secure token storage, and shared API contract | Cross-platform acceptance, negative auth/security tests, store-ready builds, owner release approval |
| Media, notifications, and privacy | Email/media provider compatibility, consent, format/size limits, retention/deletion rules | Provider-backed email/media lifecycle and cleanup | Upload abuse/security tests, 24-hour customer-image deletion, published-media access checks |
| Hosting, CI/CD, and recovery | Owner confirms budget, service compatibility, domain ownership, GitHub protection alternative | Separate local/test/staging/prod configuration, reviewed deploy/migration/rollback, monitoring/backups | Provider-cost approval, secrets review, restore test meeting P3-15, controlled deployment approval |
| Release quality and acceptance | Browser/device matrix and operational/legal owner assignments | Accessibility, security, performance, E2E and UAT evidence | WCAG 2.2 AA and approved P3-14 targets; owner sign-off before production |

No phase or milestone may be considered complete from documentation alone. Actual implementation, tests, operational evidence, and owner acceptance are required.

## Scope exclusions and stop rule

- Do not begin Step 3 until the owner reviews the Step 2 implementation report and explicitly authorizes the next milestone.
- Do not scaffold `apps/mobile/`, install Flutter/Dart packages, create Android/iOS projects, or start M0–M6 without separate explicit authorization.
- Do not modify the authoritative recipe workbook, import recipe data, build recipe APIs or the admin application, train/integrate AI, provision production services, stage, commit, or push.
- Keep estimates and delivery dates unset until staffing, budget, approvals, and dependencies are known.
