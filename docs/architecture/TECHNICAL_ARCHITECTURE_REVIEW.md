# Technical Architecture Review

**As of:** 2026-12-08
**Status:** Findings and recommendations reconciled with owner decisions recorded 2026-12-08. Provisional and deferred choices remain labeled; this is not implementation authorization.

## Update 2026-12-14 — Flutter customer mobile app (P4-06)

The owner has approved a **Flutter customer mobile app** as a third frontend alongside the React customer website and React admin dashboard. It is a documentation/architecture direction only: no mobile project, SDK, package, build, test, or release exists, and `apps/mobile/` is proposed rather than created.

- **Shared API, separate auth transport.** All three clients use the same `/api/v1` contract. The React customer and admin web clients keep Sanctum stateful cookies, CSRF, and exact CORS/stateful domains. The Flutter app uses a Sanctum personal access token in `Authorization: Bearer <token>` and must not use browser CSRF cookies. Token issuance, expiry, rotation, revocation, logout, per-device handling, and secure Keystore/Keychain storage are design gates.
- **Customer parity.** The mobile app covers the same C-01–C-14 journeys and the same six fixed categories (Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin, with Jack/Polos under Jackfruit). The P4-01 age-group estimate behavior and DATA-11 quantity-preservation rules apply. No new feature is created.
- **AI boundary unchanged.** Recognition remains behind the existing boundary. Mobile parity does not authorize model training, a new model service, or external image transfer.
- **Deployment.** React web stays on Vercel; the Flutter app is distributed through Android/iOS channels, calls the SnapDeploy API directly with its own base URL, and cannot rely on the Vercel rewrite or wake the sleeping container with an API request. Deployment documentation now names Supabase Storage as the S3-compatible object-storage target; R2 remains the earlier planning record.
- **Review risk.** The existing repository evidence is mixed: later implementation reports and the OpenAPI describe implemented recognition/admin/media work while older status text still describes only M1/Step 2. This update does not attempt to reconcile unrelated historical status. It records the mobile direction without asserting that any mobile or AI work is implemented.

## Observed architecture

The monorepo has a React/TypeScript customer PWA, a separate Laravel API, PostgreSQL, and a reserved admin-app directory. This broadly fits the intended split customer/admin experience. The customer app already contains screens, services, query hooks and API adapters. The Laravel application has Sanctum stateful middleware and one authenticated `GET /api/v1/user` route. The admin app has no source. This is partial existing implementation, not a completed system and not permission to extend it.

## Compatibility and local integration

- Node 24.23.0 meets the installed Vite 8.3.8 requirement; React 19.3.1 and React Router DOM 7.18.6 resolve in the customer dependency tree.
- PHP 8.5.13 meets Laravel 13's supported PHP range; Composer platform checks pass and PostgreSQL extensions are loaded.
- PostgreSQL services `postgresql-x64-18` and `postgresql-x64-19` are both Running according to `sc.exe queryex`. Their service commands point to separate PostgreSQL 18/19 `pg_ctl.exe` installations and data directories; corresponding `postgres.exe --version` commands report 18.7 and 19.0. `pg_isready` accepts connections on ports 5433 and 5432. CIM denied inspection of active child processes, and SQL `SHOW server_version` could not authenticate without passwords. The configured service/install versions are established; SQL confirmation of the application's connection and database/role provisioning remain pending.
- Owner selected `localhost` consistently for local browser/API development; examples still need alignment in a separately authorized configuration task. Exact production domains are deferred until hosting is selected.

## Findings

### API implementation and contract are far apart

The proposed contract describes recipe catalog, pantry, recommendations, recognition, admin CRUD, videos, uploads and lifecycle actions. The current backend has only `/api/v1/user`; no domain controllers or catalog/pantry migrations were found. Customer code already expects endpoints for recipes, ingredients, categories, saved recipes and history. Keep the API design “proposed”; do not describe it as implemented or final.

### Quantity representation must preserve source text

The proposed `recipe_ingredients` schema requires numeric `amount`. That cannot preserve “to taste,” “as needed,” unspecified entries, size/length wording or bounded ranges. The current quantity investigation has 57 qualitative/missing/descriptor records and 50 separate numeric ranges. **Owner-approved DATA-11 principles (2026-12-08):** retain exact original quantity wording, units and source references; create parsed numeric values only when supported by evidence; do not invent missing quantities, automatically select range endpoints, or perform unsupported unit conversions. Final schema/API shape is deferred until Phase 2 source review. Numeric conversion, range selection and serving calculations remain subject to these principles and any additional required approval; no schema is approved.

### Category scope and assignment are confirmed

The owner confirmed exactly six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit. Each recipe has exactly one main category. Admins may edit display order and descriptive display details only; they may not create, delete, or rename canonical categories. Older eight-category statements including Rice/Fish are superseded. Update conceptual documentation accordingly; this does not freeze a schema/API contract.

### Auth and access boundaries are directionally sound but incomplete

The design keeps authorization server-side and proposes Sanctum stateful cookies/CSRF for first-party browser apps. The owner selected `localhost` for local browser/API work, separate customer/admin apps on one shared Laravel API, a small least-privilege admin role set, mandatory MFA for every admin, email verification, and password reset. Production domains are deferred to Phase 3. Exact admin role/actions and session expiry/recovery/revocation must be finalized before implementation; customer suspension/deletion/export rules are due before public release. Guest recommendations remain open for Phase 3.

### Media and admin requirements are incomplete

Recipe videos are represented in the conceptual model. Owner direction: keep approved recipe media public and separate from private, temporary customer uploads. Exact access/retention rules are due before upload implementation. Recipe image requirements, upload limits, video hosting/processing, captions and external-provider policy remain open for Phase 3. The admin app/API is not present. Do not implement or select providers as part of this review.

### Recognition remains deferred

The design specifies mock/manual recognition and defers external AI/model training. Maintain that boundary. Do not send images to an external provider or create training data during background setup.

### Deployment and operations are proposals

Hosting/provider, region/data residency and budget are deferred to Phase 3. Production domains are deferred until hosting is selected. Numeric RPO/RTO targets are deferred until hosting and production needs are known; a successful restore test is required before release. The proposed Cloudflare/Render topology is not an infrastructure decision.

## Recommendations before implementation

1. Propagate the confirmed category assignment and admin display rules without freezing schema/API contracts.
2. Decide or explicitly defer quantity representation; retain the source quantities unmodified until Phase 2 review.
3. Align local browser/API examples to `localhost` only in an approved configuration task; finalize production domains after hosting selection.
4. Finalize session expiry/recovery/revocation before implementation and account suspension/deletion/export before public release.
5. Finalize media access/retention before uploads; defer hosting and recovery targets to Phase 3, with restore test required before release.
6. Recheck stack compatibility before implementation/deployment and verify the PostgreSQL connection/database role before API integration.
7. Treat P4-06 as a documented direction, not authorization: design mobile token lifecycle/secure storage and obtain separate approval before scaffolding `apps/mobile/` or adding Flutter packages.

**No source code, configuration, database, package or recipe workbook was modified.**
