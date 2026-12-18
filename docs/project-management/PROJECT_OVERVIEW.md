# RasaLanka 2.0 — Project Overview

**Status:** M1 customer authentication is committed and CI-verified. Step 2 database schema is implemented locally on PostgreSQL 18.7 and awaits owner review; no recipe data is imported.
**Last verified:** 2026-12-09
**Current implementation status:** Customer PWA lint, 218 tests, and production build passed for M1; Laravel has stateful Sanctum auth, a versioned response envelope, OpenAPI foundation, and framework/Sanctum migrations. The four M1 review findings have regression coverage. Step 2 added 13 database tables and reference rows (six categories, four roles) to PostgreSQL 18.7; the schema suite passes locally, and the recipe/catalog tables contain no source data. Email verification/password reset, admin app, recipe APIs/import, publication, MFA behavior, and permission grants remain unimplemented. M1 CI passed on commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; Step 2 is not pushed and has no remote CI run. The Flutter customer app is owner-approved (P4-06) but has no source, scaffolding, dependencies, tests, or release; no `apps/mobile/` directory exists. See [STEP_2_DATABASE_IMPLEMENTATION_REPORT.md](STEP_2_DATABASE_IMPLEMENTATION_REPORT.md).

> **Current-scope correction (2026-12-08):** Exactly six customer-facing categories are approved: Brinjal, Chicken, Jackfruit, Parippu, Potato, and Pumpkin. Jack and Polos belong under Jackfruit while retaining their distinct recipe identities. Older eight-category statements are superseded. Historical snapshot sections are identified below; the [final background report](BACKGROUND_SETUP_FINAL_REPORT.md), [decision register](DECISION_REGISTER.md), and [roadmap](DEVELOPMENT_ROADMAP.md) control current status.

## Purpose

RasaLanka 2.0 is a Sri Lankan cuisine recipe discovery and cooking-assistance platform. It has a customer-facing, mobile-first React Progressive Web App (PWA), a proposed Flutter customer mobile app, and a separate React admin dashboard. All three use one Laravel REST API and PostgreSQL database.

## Confirmed scope

- Customer registration, sign-in/sign-out, profile management, ingredient entry and editing, recipe discovery, serving scaling, missing-ingredient display, and guided cooking.
- Image capture/upload and mock/manual recognition results. Training and integrating an ingredient-recognition model are explicitly deferred.
- Recipe browsing/search, categories, details, ordered instructions, and multiple videos per recipe.
- **Customer platform parity (P4-06):** the React customer website and the proposed Flutter customer mobile app cover the same customer journey: splash/onboarding; registration/login/logout/profile; ingredient image capture/upload; mock/manual recognition; ingredient selection, editing, and quantity; serving selection and the approved age-group estimate calculation; recommendations with included and missing ingredients; search and the six fixed categories; recipe details with quantities; multiple published videos; and step-by-step cooking. No new feature is created by this parity statement.
- Admin authentication and role-based authorization; dashboard; customer, recipe, ingredient, category, video, profile, and relevant settings management.
- Approved customer-facing categories (confirmed 2026-12-08): exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit while retaining their recipe identities. Rice and Fish are not approved categories absent a new requirement.
- The original brief lists seven expected Excel workbooks. A historical 2026-12-08 audit examined ten externally located workbooks, whose taxonomy and identity conflict; these are not the current Phase 2 release dataset. The controlled Phase 2 source is the preserved 47-recipe/744-row source-copy workbook; no recipe is approved for release. See the [Phase 2 final report](../../data/recipes/reports/PHASE_2_FINAL_COMPLETION_REPORT.md).
- Design, implementation, testing, and deployment milestones are expected to be validated; the brief requests commits and pushes for completed milestones.

## Confirmed project inputs and gaps

| Item | Finding |
|---|---|
| Local folder `D:\Rasa_Lanka` | Historical first-inspection note. The folder now contains the customer PWA, Laravel API, admin placeholder, docs, data and research trees. |
| GitHub `SahanNimnaka/Rasa_Lanka` | Private repository, default branch `main`, M1 commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; CI active. |
| Workbook names | Ten actual workbooks were found under `C:\Users\User\Documents\FYP\Recipe - 3` and its parent. All 44 worksheets were inspected read-only; see the audit report. |
| Existing implementation/dependencies | React customer web app/PWA and Laravel/Sanctum foundation are present; Step 2 schema migrations/models/tests are in the uncommitted local worktree pending owner review. No Flutter SDK, mobile project, or mobile dependency is present; `apps/mobile/` is proposed only. |
| Previous stack | React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router, Axios, Lucide React, PWA; Laravel 12, PHP 8.3, REST API; PostgreSQL 18.4. This is a stated previous proposal, not verified deployed software. |

## Proposed high-level architecture

```text
Customer web app/PWA ─┐
Customer mobile app ──┼── HTTPS / versioned JSON API ── Laravel API ── PostgreSQL
Admin dashboard ──────┘                                  │
                                                         └── private media storage/CDN
                                                              images and recipe videos
```

Owner direction (P1-02, P4-06): maintain separate customer-web, customer-mobile, and admin frontend applications using one shared Laravel API. Keep the Laravel API as the authorization authority. Use `localhost` consistently for local browser/API work; local mobile development reaches the host through a LAN address or emulator alias. Production domains remain deferred until hosting is selected. Shared frontend packages and deployment/provider details remain proposals, not implementation decisions. The Flutter app is proposed at `apps/mobile/` and is not present in the repository.

## Working principles

1. Treat only the owner-approved, reconciled workbook set as authoritative; review and map every source record before importing.
2. Keep recipe identity/origin distinct from customer-facing category taxonomy. Each recipe has exactly one main category; keep the six category names fixed. Admins may edit display order/descriptive display details only.
3. Keep recognition behind a replaceable service boundary. The first implementation returns mock/manual results and never calls or trains a model.
4. Scale recipe ingredient quantities from a recipe's base serving count; retain original values and units.
5. Enforce access control, validation, and ownership on the server for every protected API operation.
6. Version public API contracts and document them; do not make a client-side role check the security boundary.
7. Do not promise offline support for private user data or uploads until cache and synchronization behavior is explicitly designed.

## Owner decisions and remaining gates

- **Provisional stack:** React 19, Vite 8, Laravel 13, PHP 8.5, PostgreSQL 18.7; recheck compatibility before implementation/deployment.
- **Approved planning baseline (P3-01–P3-15):** React 19/TypeScript/Vite 8/Tailwind 4; Laravel 13/PHP 8.5/Sanctum; PostgreSQL 18; Node 24. Cloudflare Pages, Render Singapore, R2 and Stream were the earlier approved planning topology; P4-02/P4-05/P4-06 update the current target to Vercel + SnapDeploy Free Option B + Supabase (including Supabase Storage) for FYP demonstration/staging. Exact plans, budget, domain and production configuration remain gates.
- **Three-frontend direction (P4-06):** React customer website, Flutter customer mobile app (proposed, not implemented), and React admin dashboard share the same `/api/v1` API and customer feature set. The Flutter app uses mobile bearer tokens, not browser cookies, and is distributed outside Vercel.
- **Recorded local/auth direction:** use `localhost`; customer sessions target 30-minute idle/8-hour absolute limits; admin sessions target 15-minute idle/8-hour absolute limits; all admins require MFA and named least-privilege roles. Customer email verification/password reset is required but unimplemented; exact admin permissions/recovery operations remain to be implemented. Mobile token issuance/expiry/revocation/logout are API-design gates.
- **Recorded media boundary:** approved public recipe media is separate from private customer images, which have a 24-hour deletion target; enforcement remains unimplemented.
- **Operations:** P3-15 records RPO 24 hours/RTO 4 hours, encrypted daily/provider backups where available, and monthly restore tests. Provider capability, cost and actual restore evidence remain pending.
- **Phase 2 data gate:** the preserved source-copy workbook has 47 active recipes/744 ingredient rows, with 0 approved for release and no corrections applied. The separate v4 review workbook is not an import authorization.

## Current limitation

The local `main` branch tracks `origin/main` at the delivered M1 commit `bef449b98d0f0c312af47982dae31ff8a4b3dbe2`; current Step 2 changes are local and uncommitted. M1 CI passed; no remote CI has run on Step 2. Owner decision P1-14/P3-13 permits direct commits/pushes to `main`, requires CI on pushes, and prohibits force-push and branch deletion. GitHub Free currently leaves `main` unprotected; this work has not changed GitHub settings. No Step 2 changes were staged, committed, or pushed.

## Documentation and workbook review — 2026-12-08

This section preserves an earlier analysis snapshot. Its taxonomy and environment claims are superseded by the current-scope correction above and the dated setup reports. Recommendations remain proposals unless explicitly marked confirmed.

### Confirmed status

- The project folder contains the ten analysis documents only. The source workbooks are outside it: eight category-specific workbooks plus two consolidated workbooks.
- The GitHub repository has no branches or commits. The local Git CLI is not available on PATH, and `D:\Rasa_Lanka` is not a Git worktree.
- No local Node/npm, PHP/Composer, PostgreSQL client, or Docker CLI is available on PATH. This is an environment readiness finding, not a request to install tools.
- Superseded at the owner's direction on 2026-12-08: the earlier eight-category proposal is replaced by exactly six customer-facing categories, Brinjal, Chicken, Jackfruit, Parippu, Potato, and Pumpkin. Jack and Polos belong under Jackfruit; do not add Rice/Fish absent a new requirement.

### Workbook audit findings

- The category workbooks contain 20 unique recipe IDs and 337 recipe-ingredient rows. The consolidated master and flattened workbooks agree with each other at 59 recipe IDs and 889 ingredient rows, but not with the category workbooks.
- Only 14 category IDs occur in the master, and 11 of those 14 have different recipe-title text. Six category IDs are absent from the master (three Fish, two Parippu, one Polos).
- The master taxonomy includes Dhal and Rice, excludes Fish, and treats Polos as part of Jackfruit. The owner resolved the public taxonomy by mapping Dhal to Parippu and adding Rice and distinct Fish; the underlying recipe data still does not reconcile.
- Import is blocked pending a source-of-truth choice, recipe identity mapping, source/content validation, and review of unresolved quantity/yield/time issues. Details are in [RECIPE_WORKBOOK_AUDIT_REPORT.md](../../data/recipes/reports/RECIPE_WORKBOOK_AUDIT_REPORT.md).

### Material review findings and proposed resolutions (unapproved)

| Current situation | Issue | Recommendation | Approval |
|---|---|---|---|
| The owner approved exactly six public categories, one main category per recipe, and display-order/descriptive-detail edits only for admins. | Database/API drafts contained broader many-to-many/category CRUD proposals. | Reflect the one-category direction and restricted display edits in conceptual docs; do not freeze schema/API contracts or allow canonical category create/delete/rename. | Owner decision recorded; no category decision remains open. |
| Customer ingredient image upload exists; recipe images and admin image management do not have a complete requirement, database entity, or API flow. | The image feature is incomplete end-to-end. | Add recipe-image metadata/storage lifecycle and admin upload/replace/delete; keep customer ingredient images private/temporary and distinct from catalog media. | Confirm image scope/constraints. |
| Earlier brief explicitly defers model training/integration and requires mock/manual recognition. The newer architecture wording mentions a separate AI service integrated at a final stage. | These statements can be read as conflicting scope. | Keep mock/manual recognition for the approved present phase; preserve a provider boundary. Treat any real service integration as a separately approved final milestone and do not train/build a pipeline without separate approval. | Yes |
| Recipe browsing is public, while recommendations and pantry APIs are authenticated. | Guest access to manual ingredient entry/recommendations is not settled. | Decide whether recommendations require an account or support a non-persisted guest pantry. | Yes |
| Database/API use both `recipe_categories` and broad category CRUD. | Data model permits more flexibility than confirmed product rules. | Start with one canonical category FK if only one category is needed; retain a pivot only if multi-category assignment is confirmed. | Yes |
| Upload strategy and storage are described generically. | Public recipe assets, private customer images, and video playback need different access policies. | Keep originals and customer images private; serve only approved published derivatives/videos through a public CDN or short-lived signed playback URLs. | Approve provider and access policy. |
| API outline names resource groups but not all operations and response behaviors. | Admin user actions, recipe image endpoints, settings verbs, reorder semantics, and serving scaling are incomplete. | See proposed API corrections in [API_DESIGN.md](../api/API_DESIGN.md). | Review/approve before contract freeze. |

### Hosting recommendation for approval

Proposed low-operations architecture: Cloudflare Pages for customer/admin static frontends; Render Singapore for the Laravel container and managed PostgreSQL; Cloudflare R2 for recipe images; Cloudflare Stream for managed video upload/encoding/delivery. It preserves PostgreSQL and separates durable media from application compute. Costs are usage-based and must be recalculated for the final sizes/region; free Render services/databases are not production-safe. Alternatives and source links are in [SYSTEM_ARCHITECTURE.md](../architecture/SYSTEM_ARCHITECTURE.md).

### Immediate prerequisites

1. Resolve workbook source-of-truth and approve row-level recipe mappings before any import; candidate v3 remains unapproved for production.
2. Resolve recipe-image scope and guest recommendation behavior at their Phase 3 gates; recognition remains mock/manual unless a separate AI milestone is approved.
3. Apply the provisional stack and architecture only after explicit development approval; hosting/production domains and branch-protection enforcement remain deferred. The CI workflow itself is active under the M1 authorization.

No application code, package installation, database change, data import, repository initialization, commit, push, or deployment was performed.
