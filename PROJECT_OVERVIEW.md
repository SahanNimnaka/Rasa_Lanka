# RasaLanka 2.0 — Project Overview

**Status:** Architecture and requirements analysis only  
**Analysis date:** 2026-12-08  
**Implementation status:** Not started; no application code, migrations, packages, or recipe data have been created.

## Purpose

RasaLanka 2.0 is a Sri Lankan cuisine recipe discovery and cooking-assistance platform. It has a customer-facing, mobile-first Progressive Web App (PWA) and a separate admin website. Both use a Laravel REST API and PostgreSQL database.

## Confirmed scope

- Customer registration, sign-in/sign-out, profile management, ingredient entry and editing, recipe discovery, serving scaling, missing-ingredient display, and guided cooking.
- Image capture/upload and mock/manual recognition results. Training and integrating an ingredient-recognition model are explicitly deferred.
- Recipe browsing/search, categories, details, ordered instructions, and multiple videos per recipe.
- Admin authentication and role-based authorization; dashboard; customer, recipe, ingredient, category, video, profile, and relevant settings management.
- Approved customer-facing categories (2026-12-08): Brinjal, Chicken, Parippu, Jackfruit, Potato, Pumpkin, Rice, Fish. Dhal source records map to the Parippu category; Fish remains a distinct category. Jackfruit and Polos retain separate recipe identities within Jackfruit.
- The original brief lists seven expected Excel workbooks. Ten workbooks (eight category-specific and two consolidated) have now been found outside the project folder and audited; they conflict in taxonomy and recipe identity. Do not fabricate or import recipes. See [RECIPE_WORKBOOK_AUDIT_REPORT.md](./RECIPE_WORKBOOK_AUDIT_REPORT.md).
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

Recommendation: one repository with two independently built/deployed React applications and a small shared frontend package where duplication is real. This maintains separate customer/admin UX and deployment boundaries while sharing contracts and API utilities. The Laravel API remains the authorization authority. The deployment domain/auth arrangement and media provider remain open decisions.

## Working principles

1. Treat only the owner-approved, reconciled workbook set as authoritative; review and map every source record before importing.
2. Keep recipe identity/origin distinct from customer-facing category taxonomy.
3. Keep recognition behind a replaceable service boundary. The first implementation returns mock/manual results and never calls or trains a model.
4. Scale recipe ingredient quantities from a recipe's base serving count; retain original values and units.
5. Enforce access control, validation, and ownership on the server for every protected API operation.
6. Version public API contracts and document them; do not make a client-side role check the security boundary.
7. Do not promise offline support for private user data or uploads until cache and synchronization behavior is explicitly designed.

## Decisions recommended for approval

- Prefer Laravel 13 and PHP 8.5 for a new build, rather than starting on Laravel 12/PHP 8.3; see [TECH_STACK.md](./TECH_STACK.md).
- Use PostgreSQL 18 at its current supported minor release unless the selected host explicitly supports PostgreSQL 19; see [DATABASE_DESIGN.md](./DATABASE_DESIGN.md).
- Use two frontend applications in a monorepo, sharing one API.
- Use first-party secure cookie/session authentication for browser SPAs where deployment is same-site; decide hosting domains before finalizing auth/CORS.
- Use private object storage for originals and define supported upload types, size limits, retention, video playback and processing requirements before implementation.
- Approve the authoritative source set, taxonomy, and row-level reconciliation before recipe ingestion.

## Current limitation

The analysis documents can be prepared from the brief, but repository milestone commits/pushes cannot be made against the current empty, non-Git local folder through the available tools. No repository initialization or remote write has been performed. Resolve repository setup before implementation milestones.

## Documentation and workbook review — 2026-12-08

The ten requested documents were read in full. Recommendations remain proposals unless noted; the owner subsequently approved the eight-category taxonomy recorded below.

### Confirmed status

- The project folder contains the ten analysis documents only. The source workbooks are outside it: eight category-specific workbooks plus two consolidated workbooks.
- The GitHub repository has no branches or commits. The local Git CLI is not available on PATH, and `D:\Rasa_Lanka` is not a Git worktree.
- No local Node/npm, PHP/Composer, PostgreSQL client, or Docker CLI is available on PATH. This is an environment readiness finding, not a request to install tools.
- The owner approved eight customer-facing categories on 2026-12-08: Brinjal, Chicken, Parippu, Jackfruit, Potato, Pumpkin, Rice, and Fish. Dhal maps to Parippu; Fish is distinct. Jackfruit and Polos retain separate recipe identities within the Jackfruit category.

### Workbook audit findings

- The category workbooks contain 20 unique recipe IDs and 337 recipe-ingredient rows. The consolidated master and flattened workbooks agree with each other at 59 recipe IDs and 889 ingredient rows, but not with the category workbooks.
- Only 14 category IDs occur in the master, and 11 of those 14 have different recipe-title text. Six category IDs are absent from the master (three Fish, two Parippu, one Polos).
- The master taxonomy includes Dhal and Rice, excludes Fish, and treats Polos as part of Jackfruit. The owner resolved the public taxonomy by mapping Dhal to Parippu and adding Rice and distinct Fish; the underlying recipe data still does not reconcile.
- Import is blocked pending a source-of-truth choice, recipe identity mapping, source/content validation, and review of unresolved quantity/yield/time issues. Details are in [RECIPE_WORKBOOK_AUDIT_REPORT.md](./RECIPE_WORKBOOK_AUDIT_REPORT.md).

### Material review findings and proposed resolutions (unapproved)

| Current situation | Issue | Recommendation | Approval |
|---|---|---|---|
| The owner approved eight public categories, while admin category CRUD and a flexible recipe-category many-to-many relation are also requested. | It is unclear whether admins may create/delete/rename categories or put recipes in multiple categories. | Keep the eight approved canonical categories protected; let admins edit only approved metadata/order/status. Use one category per recipe unless the owner confirms multi-category assignment. | Admin category permissions and cardinality remain open. |
| Customer ingredient image upload exists; recipe images and admin image management do not have a complete requirement, database entity, or API flow. | The image feature is incomplete end-to-end. | Add recipe-image metadata/storage lifecycle and admin upload/replace/delete; keep customer ingredient images private/temporary and distinct from catalog media. | Confirm image scope/constraints. |
| Earlier brief explicitly defers model training/integration and requires mock/manual recognition. The newer architecture wording mentions a separate AI service integrated at a final stage. | These statements can be read as conflicting scope. | Keep mock/manual recognition for the approved present phase; preserve a provider boundary. Treat any real service integration as a separately approved final milestone and do not train/build a pipeline without separate approval. | Yes |
| Recipe browsing is public, while recommendations and pantry APIs are authenticated. | Guest access to manual ingredient entry/recommendations is not settled. | Decide whether recommendations require an account or support a non-persisted guest pantry. | Yes |
| Database/API use both `recipe_categories` and broad category CRUD. | Data model permits more flexibility than confirmed product rules. | Start with one canonical category FK if only one category is needed; retain a pivot only if multi-category assignment is confirmed. | Yes |
| Upload strategy and storage are described generically. | Public recipe assets, private customer images, and video playback need different access policies. | Keep originals and customer images private; serve only approved published derivatives/videos through a public CDN or short-lived signed playback URLs. | Approve provider and access policy. |
| API outline names resource groups but not all operations and response behaviors. | Admin user actions, recipe image endpoints, settings verbs, reorder semantics, and serving scaling are incomplete. | See proposed API corrections in [API_DESIGN.md](./API_DESIGN.md). | Review/approve before contract freeze. |

### Hosting recommendation for approval

Proposed low-operations architecture: Cloudflare Pages for customer/admin static frontends; Render Singapore for the Laravel container and managed PostgreSQL; Cloudflare R2 for recipe images; Cloudflare Stream for managed video upload/encoding/delivery. It preserves PostgreSQL and separates durable media from application compute. Costs are usage-based and must be recalculated for the final sizes/region; free Render services/databases are not production-safe. Alternatives and source links are in [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md).

### Immediate prerequisites

1. Resolve the workbook source-of-truth and approve row-level recipe mappings before any import; the eight-category taxonomy is approved.
2. Resolve category cardinality, recipe-image scope, guest recommendations, and whether real AI integration is in scope at a later approved milestone.
3. Confirm repository/GitHub access and configure the local development toolchain only after explicit development approval.

No application code, package installation, database change, data import, repository initialization, commit, push, or deployment was performed.
