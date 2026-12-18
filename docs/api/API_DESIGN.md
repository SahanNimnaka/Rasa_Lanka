# RasaLanka 2.0 — API Design

**Status:** M1 auth envelope/routes are implemented locally and described in [openapi.yaml](openapi.yaml). The four supplied M1 findings were mapped to tests and verified locally. Remaining customer/admin/catalog routes are proposed only; no recipe-domain functionality is implemented. The Flutter customer app's bearer-token authentication is proposed (P4-06): no mobile token endpoint, token lifecycle, or mobile client is implemented, and the OpenAPI contract does not yet authorize one.

> **Quantity dependency:** DATA-11 preservation principles are owner-approved; final recipe quantity payload/schema fields are deferred until Phase 2 review. The current numeric-only amount in the proposed database design is not an approved API contract. This does not authorize imports, transformations, or application development.

## Conventions

**M1 status (2026-12-09):** the envelope, pagination and authentication conventions below are implemented for customer authentication. Catalog paths appear in the OpenAPI foundation as **contract only**; no recipe-domain route, table or data is implemented. The same envelopes and pagination apply to the proposed Flutter client; its bearer-token authentication does not change the JSON contract.

- Base path: `/api/v1`; HTTPS only outside local development.
- JSON request/response bodies; UTF-8; ISO-8601 timestamps; stable opaque resource IDs.
- **Success envelope:** `{ "success": true, "data": <item|array>, "meta": { "api_version": "v1" } }`. Collections add a top-level `links` object (`first`, `last`, `prev`, `next`).
- **Pagination convention:** `page` (default 1, minimum 1) and `per_page` (default 15, minimum 1, maximum 100), stable sort order. Paginated responses add `meta.pagination` with `current_page`, `per_page`, `total`, `last_page`, `from` and `to`.
- **Error envelope:** `{ "success": false, "error": { "code": <stable_code>, "message": <safe_message>, "details"?: <field_errors> }, "meta": { "api_version": "v1" }, "request_id": <uuid> }`. The same request ID is returned in the `X-Request-ID` header. Server errors never expose exception details.
- **Error codes:** `bad_request`, `unauthenticated`, `forbidden`, `not_found`, `method_not_allowed`, `conflict`, `payload_too_large`, `unsupported_media_type`, `csrf_token_mismatch`, `validation_failed`, `too_many_requests`, `request_failed`, `internal_server_error`.
- Validate all client input on the server. Use Laravel request validation and authorization policies.
- Never return stack traces, SQL, private storage paths, secrets, or cross-customer data.
- Authentication, authorization, error mapping, and API versioning are server responsibilities.

The machine-readable foundation is [openapi.yaml](openapi.yaml). It documents customer authentication and the catalog read contract; it does not authorize catalog implementation or recipe content release.

## Phase 3 approved contract position

P3-01/P3-02 establish the approved implementation platform and planning topology. P3-12 approves `/api/v1` JSON REST principles, stable success/error envelopes, pagination, request IDs and server-side validation/authorization; detailed resource schemas remain proposals until reviewed.

No recipe-domain payload/schema is frozen by those principles. The M1 auth paths and envelopes are implemented locally; catalog routes remain contract-only. No recipe import is authorized. Production origin names and cookie/CORS/Sanctum configuration remain deferred until deployment-domain selection.

## Authentication model

Owner decisions: use separate customer/admin frontends over one shared Laravel API; use `localhost` consistently in local browser/API development; require customer email verification/password reset; require MFA for every admin and use the P3-07 role baseline. P3-06 sets customer session limits at 30-minute idle/8-hour absolute and admin limits at 15-minute idle/8-hour absolute. M1 now applies the customer limits; admin limits, password-change revocation, production domains, recovery details, and mail delivery remain implementation gates. These directions do not freeze remaining endpoint names or payload schemas.

**M1 implementation status:** customer registration, login, logout and current-user retrieval are implemented with stateful Sanctum cookie sessions and CSRF. The canonical frontend paths are `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/logout` and `/api/v1/auth/me`; aliases `/api/v1/register`, `/api/v1/login`, `/api/v1/logout`, `/api/v1/me` and `/api/v1/user` are also implemented. Roles are assigned server-side and client-supplied role/verification fields are ignored. Customer idle expiry is configured to 30 minutes and current-user routes enforce an 8-hour absolute lifetime. Email verification, password reset, and profile mutation are not implemented. Admin login with mandatory MFA enforcement, admin MFA enrolment/verification/recovery, admin logout, admin profile, and RBAC permissions are implemented in Step 4. Registration currently establishes a session before email verification and therefore does not meet the full C-01 account-lifecycle requirement.

| Method/path | Access | Purpose |
|---|---|---|
| `GET /sanctum/csrf-cookie` | Public/session setup | Initialize CSRF cookie for stateful SPA auth (**implemented in M1**). |
| `POST /api/v1/auth/register` (alias `POST /api/v1/register`) | Public, throttled | Register a customer; reject privileged role assignment from request data (**implemented in M1**). |
| `POST /api/v1/auth/login` (alias `POST /api/v1/login`) | Public, throttled | Customer login (**implemented in M1**). |
| `POST /api/v1/admin/auth/login` | Public, stricter throttle | Admin login; reject accounts without admin permission (**implemented in Step 4**; mandatory MFA enforced after login). |
| `POST /api/v1/admin/mfa/verify` | Pending-MFA session | Verify TOTP code; establish full admin session (**implemented in Step 4**). |
| `POST /api/v1/admin/mfa/enrol` | Pending-MFA session | Generate TOTP secret and provisioning QR URI (**implemented in Step 4**). |
| `POST /api/v1/admin/mfa/confirm` | Pending-MFA session | Confirm enrolment with TOTP + password; enable MFA and issue recovery codes (**implemented in Step 4**). |
| `POST /api/v1/admin/mfa/recover` | Pending-MFA session | Recover admin session with password + recovery code (**implemented in Step 4**). |
| `POST /api/v1/admin/auth/logout` | Authenticated + MFA-verified | Invalidate admin session; audit logout (**implemented in Step 4**). |
| `GET /api/v1/admin/me` | Authenticated + MFA-verified | Return caller's safe profile and MFA status (**implemented in Step 4**). |
| `POST /api/v1/admin/roles/assign` | Authenticated + MFA-verified + `roles.manage` | Assign or change a user's administrative role. super_admin only. (**implemented in Step 4**). |
| `POST /api/v1/auth/logout` (alias `POST /api/v1/logout`) | Authenticated | Invalidate the current session (**implemented in M1**). |
| `GET /api/v1/auth/me` (aliases `GET /api/v1/me`, `GET /api/v1/user`) | Authenticated | Return caller's safe profile and relevant capability summary (**implemented in M1**). |
| `PATCH /api/v1/me` | Authenticated | Update caller's allowed profile fields (**not implemented in M1**). |
| `POST /api/v1/auth/email/verification-notification`, `GET /api/v1/auth/email/verify/{id}/{hash}`, `POST /api/v1/auth/password/forgot`, `POST /api/v1/auth/password/reset` | Public/authenticated as appropriate, throttled/signed | Proposed lifecycle endpoints; exact Laravel-compatible routes, payloads, expiry and mail provider must be reviewed before implementation. None is implemented in M1. |

### Client authentication matrix (proposed mobile addition)

P4-06 adds a Flutter customer app without changing the React web session mechanism or the admin MFA/RBAC model. The **resource contract is shared**; only the credential transport differs.

| Client | Authentication mechanism | CSRF / cookies | Credential storage | Status |
|---|---|---|---|---|
| React customer website (`apps/customer`) | Sanctum stateful cookie/session after `/sanctum/csrf-cookie`; `X-XSRF-TOKEN` on mutating requests | Required; secure/HttpOnly session cookie and readable CSRF cookie | Browser-managed cookies; no first-party session token in local storage | Implemented foundation for M1 auth |
| Flutter customer app (`apps/mobile`, proposed) | Sanctum personal access token sent as `Authorization: Bearer <token>` | **Not used**; mobile must not depend on browser cookies or CSRF bootstrap | Android Keystore or iOS Keychain-backed secure storage; never `SharedPreferences`, plain files, logs, or source | Proposed; not implemented |
| React admin dashboard (`apps/admin`) | Approved admin authentication with mandatory MFA; server-side RBAC | Browser cookie/session and CSRF as approved for admin | Browser-managed cookies; MFA state server-side | Admin auth/MFA/RBAC implemented in Step 4; production gates remain |

**Required mobile token lifecycle work (not yet designed or implemented).** The API design must define, review, and test:

1. **Issuance:** how a verified customer exchanges credentials for a token, including email-verification and suspension rules, rate limits, device naming, and whether multiple devices are allowed.
2. **Expiry:** token lifetime, idle/absolute policy interaction, clock/expiry response, and re-authentication behaviour.
3. **Revocation:** logout of the current token, revoke-all-devices, password-change revocation, suspension/account-status revocation, and admin/support revocation authority if approved.
4. **Rotation:** whether tokens rotate, how a client stores a replacement safely, and how failed rotation avoids lockout.
5. **Transport and storage:** HTTPS only, Bearer header only, no token in URLs/query strings/logs, and Keystore/Keychain-backed storage.
6. **Errors:** stable 401/403 responses that do not distinguish missing, expired, revoked, or wrong-owner resources beyond safe guidance.

No mobile token endpoint path, request body, response body, token format, or lifetime is frozen by this document. Those are API-design deliverables under M0/M2 and must be added to the reviewed OpenAPI contract before implementation. Do not copy the browser CSRF flow into the mobile app.

**Shared contract for all clients.** `/api/v1`, JSON envelopes, validation field errors, request IDs, pagination (`page`, `per_page`), stable resource naming, ownership/authorization, publication visibility, and the six-category taxonomy are identical across React web, Flutter, and admin. Client-specific convenience fields are not a reason to fork resource shapes. React and Flutter compatibility must be checked against the same contract tests; the admin contract remains separately authorized and permission-scoped.

## Customer/catalog routes

| Method/path | Access | Purpose |
|---|---|---|
| `GET /api/v1/categories` | Public | List public categories in configured order. |
| `GET /api/v1/recipes` | Public | Paginated published recipes; category, search, and sort filters. |
| `GET /api/v1/recipes/{recipe}` | Public | Published recipe detail with base-serving ingredients, ordered instructions, and published videos. |
| `GET /api/v1/recipes/{recipe}/videos` | Public | Optional separately paginated video list if volume requires it. |
| `GET /api/v1/ingredients` | Authenticated or public read, TBD | Ingredient search/autocomplete; do not expose admin-only metadata. |
| `GET /api/v1/me/ingredients` | Authenticated | Read own pantry entries and quantities. |
| `POST /api/v1/me/ingredients` | Authenticated | Add/update an ingredient entry; prevent duplicate semantics per agreed model. |
| `PATCH /api/v1/me/ingredients/{entry}` | Authenticated, owner policy | Edit only the caller's entry. |
| `DELETE /api/v1/me/ingredients/{entry}` | Authenticated, owner policy | Remove only the caller's entry. |
| `POST /api/v1/recommendations` | Authenticated, throttled | Return matching published recipes and explicit missing ingredients. Request may include desired servings. |
| `POST /api/v1/recipes/{recipe}/servings` | Public or authenticated, TBD | Optional calculation endpoint. Prefer client calculation from validated base recipe data unless server is required for canonical formatting. |
| `POST /api/v1/me/favorites` etc. | Authenticated | Optional; only if favourites are approved. |

Recommendations should not imply quantity sufficiency if units cannot be compared. Product decisions are needed for ranking, exact/partial matches, pantry quantity handling, exclusions, and stable pagination.

## Recognition and uploads (mock-only initial phase)

| Method/path | Access | Purpose |
|---|---|---|
| `POST /api/v1/me/ingredient-images` | Authenticated, throttled | Upload validated image to temporary/private storage or issue a bounded upload session. |
| `POST /api/v1/me/ingredient-recognition` | Authenticated, throttled | Invoke the mock/manual RecognitionPort; response must clearly identify mock status/source. |
| `DELETE /api/v1/me/ingredient-images/{id}` | Authenticated, owner policy | Delete temporary image or request expiry. |

Do not invoke an external AI provider in this project phase. Define the response schema and request/correlation IDs so an approved later provider can be substituted without changing pantry domain behavior. File size/type, retention, and direct-vs-mediated upload are TBD. The React customer website and proposed Flutter app share the same upload/recognition contract and the same customer-confirmation rule; mobile support does not authorize model training or a new AI milestone.

### Implemented: trained six-ingredient model

| Method/path | Access | Purpose |
|---|---|---|
| `POST /api/v1/ingredient-recognition` | Public, throttled (10/min per IP, `ingredient.recognition`) | Multipart `image` (jpg/png/webp, max 8 MB). Forwarded in memory to the self-hosted model service in `services/recognition` (no external AI provider, nothing stored). Returns `{status: 'completed', provider, suggestions: [{label, model_label, confidence (0-100), ingredient_id, uncertain}]}`, or `{status: 'unavailable', reason}` when `RECOGNITION_ENABLED` is false; 503 `recognition_unavailable` if the service is down. |

The route is public (not under `/me`) because the customer recognition screen is public like the catalogue. Suggestions are never auto-selected; the customer confirms each one. Labels map to catalogue ingredients through `config/recognition.php` (`parippu` maps to `Dhal`, etc.).

## Admin routes

All routes below require admin authentication plus appropriate role/permission and resource-level authorization. Route names are indicative.

| Route group | Operations |
|---|---|
| `/api/v1/admin/dashboard` | `GET` approved aggregate metrics. |
| `/api/v1/admin/customers` | `GET` paginated/search, `GET` detail, and explicitly approved state/action routes. Avoid unrestricted customer deletion. |
| `/api/v1/admin/recipes` | List/search (all publication statuses), create, read, update, archive/restore, publish/unpublish. |
| `/api/v1/admin/recipes/{recipe}/ingredients` | List/create/update/delete ingredient lines (quantity-shape validated). |
| `/api/v1/admin/recipes/{recipe}/instructions` | List/create/update/delete ordered instruction steps. |
| `/api/v1/admin/recipes/{recipe}/sources` | List/create/update source provenance records. |
| `/api/v1/admin/measurement-units` | Read-only list of measurement units for parsed quantities. |
| `/api/v1/admin/ingredients` | CRUD, active/deactivate, approved alias management. |
| `/api/v1/admin/categories` | Proposed list/read and display-order/descriptive-display-detail edits over the fixed six customer-facing categories: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Each recipe has exactly one main category. Jack and Polos source records map under Jackfruit while preserving source identity. No category create/delete/rename is authorized. |
| `/api/v1/admin/recipes/{recipe}/videos` | Add/list/update/reorder/publish/unpublish/replace/delete multiple video records per recipe. |
| `/api/v1/admin/uploads` | Create upload session or receive bounded multipart upload; finalize only after storage validation. |
| `/api/v1/admin/me` | Read/update own profile. |
| `/api/v1/admin/settings` | Read/write only the settings authorized to the caller; audit every change. |
| `/api/v1/admin/activity` | Restricted, paginated audit view if approved. |

## Upload/video contract requirements

- Accept only allowlisted media types and size limits; validate extension, declared MIME and file signature where feasible.
- Use generated storage object names; preserve original filename only as sanitized metadata.
- Enforce upload ownership, authorization, quotas, CSRF protections, and rate limits.
- Use private/quarantine state until validation succeeds. Do not serve raw upload paths from the application web root.
- For large media, consider provider-supported direct/resumable upload with short-lived scoped credentials plus authenticated finalize; otherwise use bounded API-mediated uploads. Ensure CORS and cleanup behavior.
- Store title, description, thumbnail, display order, publish status, media key/URL, MIME type, byte size, duration if available. A recipe has zero-to-many `recipe_videos`.
- Published playback must be browser-compatible and support range requests/streaming. Transcoding/adaptive streaming/captions are not assumed.

## Error behavior

| HTTP status | Typical use |
|---|---|
| 400 | Malformed request/unsupported semantic operation. |
| 401 | No valid authenticated session or mobile bearer token. |
| 403 | Authenticated but unauthorized. |
| 404 | Resource absent or intentionally concealed by policy. |
| 409 | Duplicate/state transition/version conflict. |
| 413 | Upload exceeds configured limit. |
| 415 | Unsupported content type. |
| 422 | Field validation or domain constraint errors. |
| 429 | Rate limit exceeded. |
| 500 | Generic internal error with request ID only. |

## API documentation/testing

Maintain a reviewed OpenAPI contract or equivalent generated documentation with auth, roles, validation, pagination, file upload constraints, and error responses. Add contract tests for critical customer/admin endpoints and negative authorization cases. Verify CORS/CSRF behavior in browser E2E tests against the selected deployment domains. The OpenAPI document currently describes the browser session scheme; a mobile bearer scheme is proposed but not attached to any path until the token design is reviewed. Flutter contract tests must exercise the same success/error envelopes without browser cookies.

## Review findings — endpoint coverage gaps and proposed corrections (unapproved)

The outline covers the principal customer flows but leaves several confirmed or requested operations implicit. Define these methods and contracts before freezing the API:

### Confirmed coverage that should remain

- Registration/login/logout/profile; pantry list/create/edit/remove; category and recipe browse/search/detail; recommendations with missing items; mock recognition/upload boundary; admin recipe/ingredient/category/video management; dashboard; customer management; admin profile; settings; publishing; pagination and validation errors.
- Serving scaling may be computed by the client from base quantities returned by recipe detail. The current optional `/servings` route is not required if the client behavior and exact output rules are accepted. To guarantee a canonical response, alternatively add a `servings` parameter to recipe detail and/or a pure calculation operation. Do not implement both paths with divergent rounding.
- Recipe detail may return the published video list without a separate video GET endpoint for the expected catalog size. Add separate pagination only if needed.

### Missing or underspecified endpoint groups

1. **Admin customer management:** specify `GET /admin/customers` (search/filter/paginate), `GET /admin/customers/{customer}`, and explicit status actions such as suspend/reactivate only if approved. Do not allow arbitrary account deletion/reset without a permission and audit rule.
2. **Recipe images:** if confirmed, define admin create/upload, read/replace/delete image operations, plus an upload-finalize path. Include title/alt text/access scope in metadata. User ingredient-image upload is not a substitute.
3. **Upload lifecycle:** make generic uploads purpose-bound (recipe image, video, thumbnail, customer ingredient image), owner-bound, expiring, and single-use; specify initialize/upload/finalize/status/delete actions and idempotency/retry behavior. Add quota and cleanup semantics.
4. **Video operations:** spell out admin create/list/detail/update, `PATCH .../order` or validated sort order, publish/unpublish, replace media, and delete. The video DB row lifecycle and storage deletion must be coordinated; public recipe details expose only playable published videos.
5. **Admin profile/settings:** define `GET/PATCH /admin/me`; for each approved setting define `GET/PATCH /admin/settings/{key}` or a bounded settings resource, plus validation, permission, and audit. Do not permit arbitrary environment/config edits.
6. **Ingredient management:** add explicit admin list/search/detail/create/update/deactivate/delete operations; define alias operations only if aliases are confirmed.
7. **Categories:** the owner confirmed exactly six customer-facing categories and exactly one main category per recipe: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Jack and Polos belong under Jackfruit. Admins may edit display order/descriptive display details only; they cannot create/delete/rename canonical categories. The conceptual direction is recorded; request/response shapes remain proposed and are not frozen.
8. **Recipe lifecycle:** define list/detail/create/update/archive and explicit publish/unpublish actions; document whether category/ingredient/step/video updates can be submitted atomically. Use `If-Match`/versioning only if concurrent editing needs it.
9. **Authentication lifecycle:** decide verification, forgot/reset, session revocation, and password change endpoints. Admin login must verify admin authorization and any approved MFA challenge before establishing an admin-capable session.
10. **Recognition result acceptance:** the mock result response should be labeled and typed. Pantry mutation should occur only after a customer confirms candidates; define batch upsert or reuse individual pantry writes. Do not imply model recognition in this phase.
11. **Serving/recommendation contract:** document requested servings, base servings, scaled amount representation, missing ingredient shape, score/ranking and pagination. If pantry quantities are not unit-comparable, return “ingredient present” rather than “quantity sufficient”.
12. **Media playback:** define whether recipe detail contains provider playback IDs or short-lived playback URLs. Never return storage secrets or a permanent URL for private media. Define renewal for expired signed playback.

### Cross-cutting contract requirements

- Define request/response field schemas and examples for all endpoints, especially error field names, nullable fields, enum values, pagination metadata, dates, numeric decimal serialization, and upload response states.
- Local browser/API examples should use `localhost` consistently. Production CORS origins and stateful domains are deferred until hosting selection. Sanctum SPA auth is cookie/session-based; do not document the React customer or admin web session as a bearer token. A CSRF cookie/bootstrap request is outside the versioned `/api/v1` resource namespace as documented by Sanctum. The Flutter app uses a separate bearer mechanism and must not call the CSRF bootstrap or send browser cookies. Its local development host is the machine's LAN address or emulator alias, not `localhost` from the device's perspective.
- Specify authentication behavior for public browsing, guest recommendation, and private pantry explicitly.
- Add `Cache-Control` policy: public immutable catalogue assets may be cacheable; `/me`, admin, upload, recognition and signed media responses are private/no-store unless a carefully scoped policy is approved.
- Include rate-limit headers/retry behavior and correlation IDs. Use pagination limits and safe allow-listed sort fields; never pass user sort strings directly into SQL.
- Keep error bodies stable across Laravel validation, auth, policy, storage-provider and unexpected errors; distinguish 401/403/404/409/413/415/422/429/5xx without leaking internals.

## Step 3.1 implemented Recipe Management endpoints (2026-12-09)

Implemented read endpoints are public; write endpoints require Sanctum authentication and admin role (`is_admin = true`). Public recipe reads return published recipes only.

### Categories (read-only)
- GET /api/v1/categories — list canonical categories in sort order.
- GET /api/v1/categories/{category} — show one canonical category.

### Recipes
- GET /api/v1/recipes — paginated list; query params: page, per_page (1-100), category (slug), search, published_only (default true).
- GET /api/v1/recipes/{recipe} — published recipe detail with sources, ingredients, instructions, media, validation reviews. Draft/unpublished returns 403.
- POST /api/v1/recipes — create (admin). Required: source_title, source_category_label, category_id. Optional display fields, base_servings, yield_basis, validation_status, publication_status.
- PUT/PATCH /api/v1/recipes/{recipe} — update (admin).
- DELETE /api/v1/recipes/{recipe} — archive (sets publication_status=archived); hard delete only if already archived.

### Ingredients
- GET /api/v1/ingredients — paginated list; query: search, page, per_page.
- GET /api/v1/ingredients/{ingredient} — show.
- POST /api/v1/ingredients — create (admin); normalized_name unique.
- PUT/PATCH /api/v1/ingredients/{ingredient} — update (admin).

### Authentication
Sanctum cookie session; CSRF required for stateful requests. Unauthenticated writes return 401; non-admin authenticated writes return 403.
### Limitations

Permission matrix and media upload lifecycle remain resolved via RBAC permissions (`EnsurePermission` middleware) enforced at route and policy level. Customer management endpoints remain denied-by-default except `customers.view`/`customers.suspend` (super_admin only).

## Step 4 Admin Authentication and Security (2026-12-09)

### Mandatory MFA

Every admin account must complete TOTP MFA enrolment before receiving a fully authenticated session. The login flow establishes a pending-MFA session only; no admin-capable session exists until MFA verification succeeds.

- `POST /api/v1/admin/auth/login` — validates credentials and admin role, establishes pending-MFA session, returns `mfa_required: true`.
- `POST /api/v1/admin/mfa/verify` — verifies TOTP code, establishes full admin session.
- `POST /api/v1/admin/mfa/enrol` — generates TOTP secret and provisioning URI.
- `POST /api/v1/admin/mfa/confirm` — confirms enrolment with TOTP + password, enables MFA, issues 8 recovery codes.
- `POST /api/v1/admin/mfa/recover` — recovers session with password + single-use recovery code.

Pending-MFA endpoints are outside `auth:sanctum` and operate on a session holding only `pending_mfa_user_id`. They cannot access protected customer or admin endpoints.

### Recovery Codes

- 8 recovery codes per admin, each with 128 bits of entropy (`bin2hex(random_bytes(16))`).
- Codes are returned exactly once at enrolment confirmation; never persisted in plaintext.
- Stored as bcrypt hashes only (`AdminRecoveryCode.code_hash`).
- Single-use: `used_at` is set atomically within a database transaction using `lockForUpdate()` to prevent concurrent reuse.
- Recovery requires password verification before code validation.

### Rate Limiting

| Endpoint | Limit | Scope |
|---|---|---|
| Admin login | 10/min | IP + normalized account identifier (SHA1 of email) |
| MFA verify | 10/min | IP + pending user ID |
| MFA enrol | 10/min | IP + pending user ID |
| MFA confirm | 10/min | IP + pending user ID |
| MFA recover | 10/min | IP + pending user ID |

Login failures use a generic "Invalid credentials" message regardless of whether the account exists, preventing user enumeration. Rate limiting uses both IP-based and account-based keys so distributed brute-force attacks cannot trivially bypass limits by rotating IPs.

### RBAC Permission Matrix

| Permission | super_admin | content_admin | support_admin | customer |
|---|---|---|---|---|
| dashboard.view | yes | yes | yes | no |
| admin.profile.view | yes | yes | yes | no |
| admin.profile.update | yes | yes | yes | no |
| customers.view | yes | no | yes | no |
| customers.suspend | yes | no | no | no |
| recipes.view | yes | yes | no | no |
| recipes.create | yes | yes | no | no |
| recipes.update | yes | yes | no | no |
| recipes.archive | yes | yes | no | no |
| recipes.publish | yes | yes | no | no |
| ingredients.view | yes | yes | no | no |
| ingredients.create | yes | yes | no | no |
| ingredients.update | yes | yes | no | no |
| categories.view | yes | yes | no | no |
| categories.update_display | yes | yes | no | no |
| media.view | yes | yes | no | no |
| media.upload | yes | yes | no | no |
| media.publish | yes | yes | no | no |
| settings.view | yes | no | no | no |
| settings.update | yes | no | no | no |
| audit.view | yes | no | no | no |
| roles.manage | yes | no | no | no |

- Deny-by-default: no permission = no access.
- Only `super_admin` can assign administrative roles via `POST /api/v1/admin/roles/assign` (requires `roles.manage`).
- Self-role-assignment is rejected.
- Customers cannot be elevated to administrative roles by non-`super_admin` actors.
- Arbitrary role creation is not supported; only the four approved roles exist.

### Audit Logging

All admin authentication, MFA, recovery, role assignment, and sensitive CRUD operations are recorded in `admin_activity_logs`:

- `admin.login_initiated`, `admin.login_failed`, `admin.login_denied`, `admin.login_rate_limited`, `admin.logout`
- `mfa.verify_rate_limited`, `mfa.failed`, `mfa.success`, `mfa.enrol_initiated`, `mfa.enrol_confirmed`
- `mfa.recovery_failed`, `mfa.recovery_used`
- `role.assign` (with previous and new role)
- `recipe.create`, `recipe.update`, `recipe.archive`, `recipe.delete`
- `ingredient.create`, `ingredient.update`, `ingredient.delete`

Audit log entries record actor ID, action, target type/ID, and non-sensitive context. Passwords, MFA secrets, and recovery codes are never logged.

### Protected Endpoint Summary

All admin write routes require `auth` + `mfa.verified` + `permission:X` middleware:
- `POST /api/v1/recipes` — `recipes.create`
- `PUT/PATCH /api/v1/recipes/{recipe}` — `recipes.update`
- `DELETE /api/v1/recipes/{recipe}` — `recipes.archive`
- `POST /api/v1/recipes/{recipe}/publish` — `recipes.publish` — publish a draft/unpublished recipe
- `POST /api/v1/recipes/{recipe}/unpublish` — `recipes.publish` — unpublish a published recipe
- `POST /api/v1/recipes/{recipe}/restore` — `recipes.archive` — restore an archived recipe to draft
- `POST /api/v1/ingredients` — `ingredients.create`
- `PUT/PATCH /api/v1/ingredients/{ingredient}` — `ingredients.update`
- `DELETE /api/v1/ingredients/{ingredient}` — `ingredients.update`
- `POST /api/v1/admin/roles/assign` — `roles.manage`

Admin profile and logout require `admin.profile.view`:
- `GET /api/v1/admin/me`
- `POST /api/v1/admin/auth/logout`

## Step 5 Admin Dashboard and Customer Management (2026-12-09)

### Dashboard Statistics

`GET /api/v1/admin/dashboard/stats` — requires `dashboard.view` permission.
Returns operational statistics:
- `total_customers`, `active_customers`, `suspended_customers`
- `total_recipes`, `published_recipes`, `draft_recipes`
- `total_ingredients`

### Customer Management

All customer management endpoints require `auth` + `mfa.verified` session.
- `GET /api/v1/admin/customers` — `customers.view` — paginated list with `search` and `account_status` filters
- `GET /api/v1/admin/customers/{customer}` — `customers.view` — individual customer details
- `POST /api/v1/admin/customers/{customer}/suspend` — `customers.suspend` — suspend a customer account
- `POST /api/v1/admin/customers/{customer}/reactivate` — `customers.suspend` — reactivate a suspended customer account

Customer suspension sets `account_status = 'suspended'` and `suspended_at` timestamp. Suspended customers are rejected by the `customer.suspension` middleware on protected customer routes (e.g. `/api/v1/auth/me`).

Only `super_admin` can suspend/reactivate customers. `support_admin` can view customers but cannot suspend or reactivate.

### RBAC Permission Matrix (Step 5 Additions)

| Permission | super_admin | content_admin | support_admin | customer |
|---|---|---|---|---|
| dashboard.view | yes | yes | yes | no |
| customers.view | yes | no | yes | no |
| customers.suspend | yes | no | no | no |

Access rules:
- `super_admin`: dashboard access and all customer management actions
- `support_admin`: dashboard access, customer viewing only (no suspend/reactivate)
- `content_admin`: dashboard access according to approved permissions, no customer management access
- `customer`: no admin access

### Account Lifecycle

Suspended customers cannot access protected customer functionality. The `customer.suspension` middleware checks `account_status` on all `auth:sanctum` routes and returns 403 for suspended accounts.

Customer records are never permanently deleted through the admin interface.

## Step 6 Recipe Content Management (2026-12-10)

### Publish/Unpublish/Restore

All recipe publication endpoints require `auth:sanctum` + `mfa.verified` + `permission:recipes.publish` (or `recipes.archive` for restore):

- `POST /api/v1/recipes/{recipe}/publish` — `recipes.publish` — sets `publication_status = 'published'` and `published_at = now()`. Returns 422 if recipe is archived (must restore first).
- `POST /api/v1/recipes/{recipe}/unpublish` — `recipes.publish` — sets `publication_status = 'unpublished'` and `published_at = null`.
- `POST /api/v1/recipes/{recipe}/restore` — `recipes.archive` — sets `publication_status = 'draft'` and `archived_at = null`. Returns 422 if recipe is not archived.

### Recipe CRUD (admin)

- `POST /api/v1/recipes` — `recipes.create` — creates a recipe with ingredients. Required: `source_title`, `source_category_label`, `category_id`. Ingredients accepted as array with `source_order`, `source_ingredient_name`, `quantity_kind`, `quantity_value`, `original_quantity_text`, `original_unit_text`, and other optional fields.
- `PUT/PATCH /api/v1/recipes/{recipe}` — `recipes.update` — updates recipe fields and replaces ingredients by `source_order`.
- `DELETE /api/v1/recipes/{recipe}` — `recipes.archive` — archives (sets `publication_status = 'archived'`). Hard delete only if already archived.
- `GET /api/v1/recipes` — `recipes.view` — paginated list with `search`, `category`, `publication_status` filters. Supports `published_only` (default true) and `publication_status` query params.
- `GET /api/v1/recipes/{recipe}` — `recipes.view` — full recipe detail with category, ingredients (eager-loaded with parsed unit and ingredient), instructions, sources, media, validation reviews.

### Canonical Categories

Six fixed categories (read-only for admins; no create/delete/rename): Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Each recipe has exactly one main category. `GET /api/v1/categories` lists them in sort order.

### Audit Logging

Recipe actions are recorded in `admin_activity_logs`:
- `recipe.create`, `recipe.update`, `recipe.publish`, `recipe.unpublish`, `recipe.archive`, `recipe.restore`, `recipe.delete`

## Step 7 Recipe Media Management (2026-12-10)

### Media Endpoints (admin)

All media endpoints require `auth:sanctum` + `mfa.verified` session plus the appropriate media permission:

- `GET /api/v1/recipes/{recipe}/media` — `media.view` — list all media for a recipe (images and videos), ordered by `sort_order`
- `POST /api/v1/recipes/{recipe}/media` — `media.upload` — upload an image or add a video record
- `PUT/PATCH /api/v1/recipes/{recipe}/media/{media}` — `media.upload` — update media metadata (title, description, alt_text, sort_order, status)
- `DELETE /api/v1/recipes/{recipe}/media/{media}` — `media.upload` — soft-delete media (sets status to 'deleted') and removes the stored file
- `POST /api/v1/recipes/{recipe}/media/{media}/publish` — `media.publish` — publish media (sets status to 'ready', published_at to now)
- `POST /api/v1/recipes/{recipe}/media/reorder` — `media.upload` — batch update sort_order for multiple media items

### Image Upload

- Accepted formats: JPEG, PNG, WebP, GIF
- Maximum file size: 5 MB
- Files stored on the `public` filesystem disk under `recipe_media/{recipe_id}/`
- Unique filenames generated using UUID to prevent collisions
- Original files are never overwritten; replaced images have their old file removed from storage
- Image URLs are publicly accessible via `{APP_URL}/storage/{storage_key}`

### Video Management

- Initially supports external video URLs (YouTube, Vimeo, etc.)
- Video records store `external_url` and optional `provider_reference`
- No third-party videos are downloaded or copied
- URLs are validated as valid URL format

### Media Fields

| Field | Type | Description |
|-------|------|-------------|
| `media_type` | enum | `image` or `video` |
| `storage_key` | string | Path on public disk for uploaded images |
| `external_url` | string | External URL for videos |
| `provider_reference` | string | Provider-specific reference (e.g. YouTube video ID) |
| `mime_type` | string | MIME type of uploaded file |
| `byte_size` | integer | File size in bytes |
| `duration_seconds` | integer | Video duration (optional) |
| `title` | string | Display title |
| `description` | text | Description |
| `alt_text` | string | Alt text for images |
| `sort_order` | integer | Display order |
| `status` | enum | `pending`, `ready`, `failed`, `unpublished`, `deleted` |
| `published_at` | datetime | Publication timestamp |

### Database Constraint

Exactly one of `storage_key`, `external_url`, or `provider_reference` must be set (enforced by database CHECK constraint).

### Audit Logging

Media actions are recorded in `admin_activity_logs`:
- `recipe.media.create`, `recipe.media.update`, `recipe.media.delete`, `recipe.media.publish`, `recipe.media.reorder`

### Permission Behavior

| Permission | super_admin | content_admin | support_admin | customer |
|---|---|---|---|---|
| media.view | yes | yes | no | no |
| media.upload | yes | yes | no | no |
| media.publish | yes | yes | no | no |

