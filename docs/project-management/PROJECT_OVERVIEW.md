# RasaLanka 2.0 — Project Overview

**Status:** Architecture and requirements analysis only
**Analysis date:** 2026-12-08
**Current implementation status (verified 2026-12-08):** Customer PWA source and Laravel/Sanctum scaffold exist; admin app and recipe-domain API are not implemented. Baseline framework/Sanctum migrations and recipe workbooks/reports exist. See [BACKGROUND_SETUP_STATUS_REPORT.md](BACKGROUND_SETUP_STATUS_REPORT.md) for the current inventory and approval boundary.

> **Current-scope correction (2026-12-08):** Exactly six customer-facing categories are approved: Brinjal, Chicken, Jackfruit, Parippu, Potato, and Pumpkin. Jack and Polos belong under Jackfruit while retaining their distinct recipe identities. Older eight-category statements in this document are superseded. The repository, implementation, environment, and candidate-data status below are historical snapshot text and are not the current verified status; see [BACKGROUND_SETUP_STATUS_REPORT.md](BACKGROUND_SETUP_STATUS_REPORT.md).

## Purpose

RasaLanka 2.0 is a Sri Lankan cuisine recipe discovery and cooking-assistance platform. It has a customer-facing, mobile-first Progressive Web App (PWA) and a separate admin website. Both use a Laravel REST API and PostgreSQL database.

## Confirmed scope

- Customer registration, sign-in/sign-out, profile management, ingredient entry and editing, recipe discovery, serving scaling, missing-ingredient display, and guided cooking.
- Image capture/upload and mock/manual recognition results. Training and integrating an ingredient-recognition model are explicitly deferred.
- Recipe browsing/search, categories, details, ordered instructions, and multiple videos per recipe.
- Admin authentication and role-based authorization; dashboard; customer, recipe, ingredient, category, video, profile, and relevant settings management.
- Approved customer-facing categories (confirmed 2026-12-08): exactly Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit while retaining their recipe identities. Rice and Fish are not approved categories absent a new requirement.
- The original brief lists seven expected Excel workbooks. Ten workbooks (eight category-specific and two consolidated) have now been found outside the project folder and audited; they conflict in taxonomy and recipe identity. Do not fabricate or import recipes. See [RECIPE_WORKBOOK_AUDIT_REPORT.md](../../data/recipes/reports/RECIPE_WORKBOOK_AUDIT_REPORT.md).
- Design, implementation, testing, and deployment milestones are expected to be validated; the brief requests commits and pushes for completed milestones.

## Confirmed project inputs and gaps

| Item | Finding |
|---|---|
| Local folder `D:\Rasa_Lanka` | At the first inspection it had no files; it now contains the ten requested Markdown analysis documents only. No application source or Excel workbooks are present. |
| GitHub `SahanNimnaka/Rasa_Lanka` | GitHub reports the repository is empty (no default branch/reference). |
| Workbook names | Ten actual workbooks were found under `C:\Users\User\Documents\FYP\Recipe - 3` and its parent. All 44 worksheets were inspected read-only; see the audit report. |
| Existing implementation/dependencies | None available to inspect or validate. |
| Previous stack | React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router, Axios, Lucide React, PWA; Laravel 12, PHP 8.3, REST API; PostgreSQL 18.4. This is a stated previous proposal, not verified deployed software. |

## Proposed high-level architecture

```text
Customer PWA ─┐
              ├── HTTPS / versioned JSON API ── Laravel API ── PostgreSQL
Admin website ┘                                  │
                                                 └── private media storage/CDN
                                                      images and recipe videos
```

Owner direction: maintain separate customer and admin frontend applications using one shared Laravel API. Keep the Laravel API as the authorization authority. Use `localhost` consistently for local browser/API work; production domains remain deferred until hosting is selected. Shared frontend packages and deployment/provider details remain proposals, not implementation decisions.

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
- **Provisional runtime targets:** Node 24, PHP 8.5, PostgreSQL 18. Docker and exact CI setup are deferred to Phase 3.
- **Recorded application layout:** separate customer/admin frontends with one shared Laravel API.
- **Recorded local/auth direction:** use `localhost` locally; require admin MFA for all admin accounts, customer email verification/password reset, and least-privilege named roles. Finalize session expiry/recovery/revocation before implementation. Production domains are deferred until hosting selection.
- **Recorded media boundary:** public approved recipe media is separate from private temporary customer uploads. Define access/retention before upload implementation.
- **Deferred operations:** hosting provider/region/budget and numerical RPO/RTO are deferred to Phase 3; a successful restore test is required before release.
- **Phase 2 data gate:** approve authoritative source set and row-level reconciliation before recipe ingestion; candidate v3 is not production-approved by this overview.

## Current limitation

The local Git worktree and GitHub repository are initialized and their `main` heads match. The existing worktree contains uncommitted changes that must be preserved. Owner decision recorded 2026-12-09 (P1-14/P3-13): private single-developer project; direct commits and pushes to `main` are allowed; PRs not required; mandatory reviewer approval not required; automated CI checks must run on pushes to `main`; force pushes and branch deletion must be blocked. GitHub settings/CI not changed by this record; no commit or push was performed in this review.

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
3. Apply the provisional stack and architecture only after explicit development approval; exact hosting/production domains and CI/GitHub settings remain deferred.

No application code, package installation, database change, data import, repository initialization, commit, push, or deployment was performed.
