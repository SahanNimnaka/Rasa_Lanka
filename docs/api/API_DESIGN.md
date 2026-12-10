# RasaLanka 2.0 — API Design

**Status (2026-12-10, branch `feature/step-3-recipe-ingredient-api`, uncommitted):** M1 auth routes and the Step 3 recipe/ingredient API are implemented locally and described in [openapi.yaml](openapi.yaml) and in [Step 3 recipe and ingredient API](#step-3-recipe-and-ingredient-api-implemented) below. Pantry, recommendations, recognition, media/video, publication, admin login/MFA and the remaining admin routes are proposed only.

> **Quantity dependency:** DATA-11 preservation principles are owner-approved; final recipe quantity payload/schema fields are deferred until Phase 2 review. The current numeric-only amount in the proposed database design is not an approved API contract. This does not authorize imports, transformations, or application development.

## Conventions

**Implementation status:** the envelope, pagination and authentication conventions below are implemented for M1 customer authentication and the Step 3 catalog routes. No recipe data has been imported.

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

**M1 implementation status:** customer registration, login, logout and current-user retrieval are implemented with stateful Sanctum cookie sessions and CSRF. The canonical frontend paths are `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/logout` and `/api/v1/auth/me`; aliases `/api/v1/register`, `/api/v1/login`, `/api/v1/logout`, `/api/v1/me` and `/api/v1/user` are also implemented. Roles are assigned server-side and client-supplied role/verification fields are ignored. Customer idle expiry is configured to 30 minutes and current-user routes enforce an 8-hour absolute lifetime. Email verification, password reset, admin login/session enforcement, and profile mutation are not implemented. Registration currently establishes a session before email verification and therefore does not meet the full C-01 account-lifecycle requirement.

| Method/path | Access | Purpose |
|---|---|---|
| `GET /sanctum/csrf-cookie` | Public/session setup | Initialize CSRF cookie for stateful SPA auth (**implemented in M1**). |
| `POST /api/v1/auth/register` (alias `POST /api/v1/register`) | Public, throttled | Register a customer; reject privileged role assignment from request data (**implemented in M1**). |
| `POST /api/v1/auth/login` (alias `POST /api/v1/login`) | Public, throttled | Customer login (**implemented in M1**). |
| `POST /api/v1/admin/auth/login` | Public, stricter throttle | Admin login; reject accounts without admin permission (**not implemented in M1**). |
| `POST /api/v1/auth/logout` (alias `POST /api/v1/logout`) | Authenticated | Invalidate the current session (**implemented in M1**). |
| `GET /api/v1/auth/me` (aliases `GET /api/v1/me`, `GET /api/v1/user`) | Authenticated | Return caller's safe profile and relevant capability summary (**implemented in M1**). |
| `PATCH /api/v1/me` | Authenticated | Update caller's allowed profile fields (**not implemented in M1**). |
| `POST /api/v1/auth/email/verification-notification`, `GET /api/v1/auth/email/verify/{id}/{hash}`, `POST /api/v1/auth/password/forgot`, `POST /api/v1/auth/password/reset` | Public/authenticated as appropriate, throttled/signed | Proposed lifecycle endpoints; exact Laravel-compatible routes, payloads, expiry and mail provider must be reviewed before implementation. None is implemented in M1. |

## Step 3 recipe and ingredient API (implemented)

**Status:** implemented and tested locally on branch `feature/step-3-recipe-ingredient-api`, based on Step 2 commit `53da3e3`; not committed and not CI-verified. The API uses the Step 2 schema unchanged; no migration was added.

### Access rules

| Area | Authentication | Authorization |
|---|---|---|
| `GET /categories`, `GET /categories/{slug}`, `GET /recipes`, `GET /recipes/{id}` | None (public), throttled 120/min | Only recipes with `publication_status = published` and no `archived_at` are visible. Draft, unpublished and archived recipes return `404`. |
| `/admin/recipes/**`, `/admin/measurement-units` | Sanctum stateful session plus the M1 8-hour absolute-lifetime check; bearer tokens are rejected (`401`). Throttled 60/min. | Gate `manage-recipes` (permission `recipes.manage`). |
| `/admin/ingredients/**` | Same as above | Gate `manage-ingredients` (permission `ingredients.manage`). |

A gate passes only when **all** of these hold:

- the account's `account_status` is `active`;
- its `role` is an admin role (`roles.is_admin = true`; the `customer` role never qualifies);
- that role holds the permission through `role_permissions`.

**Deny-by-default:** no migration or seeder grants either permission. In a fresh database every caller, including `super_admin`, `content_admin` and `support_admin`, receives `403` until the owner approves grants and they are inserted.

> **Unresolved authorization questions (documented, not decided):**
>
> - **Permission matrix:** the security requirements list Super/Content Admin "Proposed: manage" for recipe/ingredient CRUD, but no action-by-action matrix is approved.
> - **Admin login and MFA:** admin login and MFA (A-01/P3-07) are not implemented. Writes therefore run on the M1 customer session mechanism.
>
> Granting these permissions before admin MFA and admin session limits exist would bypass A-01. The owner must decide the grants and the admin-auth prerequisite.

### Endpoints

| Method and path | Purpose | Success |
|---|---|---|
| `GET /api/v1/categories` | Six categories ordered by `display_order`, each with a published-recipe `recipes_count`. Not paginated. | 200 |
| `GET /api/v1/categories/{slug}` | One category | 200 / 404 |
| `GET /api/v1/recipes` | Published recipe summaries, paginated | 200 / 422 |
| `GET /api/v1/recipes/{id}` | Published recipe detail: category, ingredient lines ordered by `order`, instructions ordered by `step`, sources | 200 / 404 |
| `GET /api/v1/admin/recipes` | All recipes, any status, paginated, with child counts | 200 / 422 |
| `POST /api/v1/admin/recipes` | Create a **draft** recipe, optionally with `ingredients[]`, `instructions[]` and `sources[]`, in one transaction | 201 / 422 |
| `GET /api/v1/admin/recipes/{id}` | Full recipe record with all children | 200 / 404 |
| `PATCH /api/v1/admin/recipes/{id}` | Partial update of recipe-level fields only | 200 / 422 |
| `POST /api/v1/admin/recipes/{id}/archive` | Set `publication_status = archived` and `archived_at`. Idempotent. | 200 |
| `DELETE /api/v1/admin/recipes/{id}` | Delete a **draft** recipe without sources, media or reviews; its ingredient lines and instructions cascade | 200 / 409 |
| `GET`, `POST /api/v1/admin/recipes/{id}/ingredients`; `PATCH`, `DELETE …/ingredients/{ingredient}` (an ingredient-line id) | Manage ingredient lines | 200, 201 / 404 / 422 |
| `GET`, `POST /api/v1/admin/recipes/{id}/instructions`; `PATCH`, `DELETE …/instructions/{instruction}` | Manage ordered instructions | 200, 201 / 404 / 422 |
| `GET`, `POST /api/v1/admin/recipes/{id}/sources`; `PATCH …/sources/{source}` | Manage source provenance. **No delete**, so provenance is retained. | 200, 201 / 404 / 422 |
| `GET /api/v1/admin/measurement-units` | Units available for parsed quantities. Read-only: no unit catalog is approved. | 200 |
| `GET`, `POST /api/v1/admin/ingredients`; `GET`, `PATCH`, `DELETE /api/v1/admin/ingredients/{id}` | Canonical ingredient management | 200, 201 / 409 / 422 |

**Nested binding:** child routes use scoped bindings. A line, instruction or source that belongs to a different recipe returns `404`.

**Numeric IDs:** all `{recipe}`, `{ingredient}`, `{instruction}` and `{source}` segments must be numeric. Any other value returns `404`.

### List parameters

| Parameter | Endpoints | Rules |
|---|---|---|
| `page` | All paginated lists | Integer ≥ 1; default 1 |
| `per_page` | All paginated lists | 1–100; default 15 |
| `q` | Recipes and ingredients | Up to 100 characters. Case-insensitive "contains" search over `display_title`, falling back to `source_title`; ingredients search `canonical_name`. `%`, `_` and `\` are matched literally. |
| `category` | Recipes | Category slug; an unknown slug returns `422` |
| `sort` | Recipes | Public: `name` (default) or `newest` (by `published_at`). Admin adds `updated`, and `newest` uses `created_at`. Other values return `422`. |
| `publication_status`, `validation_status`, `source_recipe_id` | Admin recipes | Exact-match filters; enum values are validated |
| `status` | Admin ingredients | `active` or `inactive` |

Filtering, counting and pagination run in SQL. Relations are eager-loaded, and a test confirms that the list query count does not grow with the number of recipes.

### Recipe write fields

- **Required on create:**
  - `source_title`: up to 500 characters.
  - `source_category_label`: up to 100 characters, the source's own label such as `Dhal`, `Jack` or `Polos`, kept verbatim.
  - `category`: exactly one slug of the six canonical categories.
- **Category rules:** `categories` and `category_id` are rejected with an explanatory message. The API does not map source labels to categories automatically. A caller (for example a future reviewed import) sends the canonical slug (`parippu` for Dhal; `jackfruit` for Jack and Polos), and the source label is preserved.
- **Optional:** `source_recipe_id` (unique when present), `display_title`, `origin_label`, `recipe_type_source`, `cooking_variation_source`, `region_source`, `source_description`, `display_description`, `source_yield_text`, `base_servings` (> 0, up to 3 decimals), `yield_basis`, `source_{preparation,cooking,total}_time_text`, `{preparation,cooking,total}_minutes` (0–100000), `{preparation,cooking,total}_time_basis`, `source_method_text`.
- **Evidence basis:** a numeric `base_servings` or `*_minutes` value is rejected unless its basis field is set to something other than `unknown`. PATCH checks the resulting record, not just the submitted fields.
- **Not writable:** `publication_status`, `validation_status`, `published_at` and `archived_at` are rejected (`422`). Publication is not part of Step 3.
- **PATCH and children:** PATCH rejects `ingredients`, `instructions` and `sources`. Use the nested endpoints for those.

### Ingredient lines and quantity preservation

Fields:

- **Required:** `source_order` (1–32767, unique within the recipe) and `source_ingredient_name`.
- **Optional:** `ingredient_id` (an existing canonical ingredient), `source_line_id`, `source_ingredient_category`, `source_is_main_ingredient`, `original_quantity_text`, `original_unit_text`, `quantity_kind`, `quantity_value`, `quantity_upper_bound`, `parsed_unit_id` (an existing unit), `preparation_note`, `source_required_label`, `source_notes`.

**Original wording:** `original_quantity_text` and `original_unit_text` are stored exactly as sent. Laravel's global middleware trims only leading and trailing whitespace. Wording such as `to taste`, `a little`, `1/2 cup`, `as required`, `1-2` and `2–3 pieces` is never rewritten or converted.

**Default kind:** `quantity_kind` defaults to `unparsed`, which means no parsed value.

**Parsed values must match the kind.** The same rule is enforced by the PostgreSQL `recipe_ingredients_quantity_shape_check`, so it holds on every driver:

| `quantity_kind` | `quantity_value` | `quantity_upper_bound` | `parsed_unit_id` |
|---|---|---|---|
| `exact` | required | must be null | optional |
| `range` | required | required, ≥ value | optional |
| `qualitative`, `unspecified`, `missing`, `ambiguous`, `unparsed` | must be null | must be null | must be null |

**Number format:** values are non-negative with up to 4 decimals. Responses return decimals as exact strings with trailing zeros removed (`"0.5"`, `"2"`), never as floats.

### Instructions and sources

**Instructions:**

- `source_order` (1–32767, unique within the recipe) and `source_text` are required; `display_text` is optional.
- Responses are always ordered by `source_order`. Public responses return `display_text` when set, otherwise `source_text`.
- Swapping two steps' orders requires moving one step to a free order first, because there is no bulk reorder endpoint.

**Sources:**

- `source_id` (unique within the recipe), `source_title`, `source_url` (`http`/`https` only, up to 2048 characters), `source_workbook`, `source_sheet`, `source_row` (≥ 1), `source_reference`, `rights_status` (`unreviewed`/`approved`/`restricted`/`unknown`), `verified_at`, `evidence_notes`.
- At least one of `source_id`, `source_title`, `source_url` or `source_reference` is required on create and must remain after any PATCH.
- URLs and attribution are stored as sent and never generated.
- Public responses expose only `title` and `url`. Workbook references, rights state and evidence notes remain admin-only.

### Canonical ingredients

- `canonical_name` is required (up to 255 characters). `description` and `status` (`active`/`inactive`) are optional.
- The server derives `normalized_name` (lower-case, collapsed whitespace) and rejects a submitted `normalized_name`.
- Names that normalize to an existing ingredient return `422` ("An ingredient with this name already exists.").
- Deleting an ingredient referenced by any recipe line returns `409`; mark it `inactive` instead.

### Audit

Every catalog write records an `admin_activity_logs` row in the same transaction as the change. Each row holds the actor, an action such as `recipe.created`, `recipe.archived`, `recipe_ingredient.updated` or `ingredient.deleted`, and the target table and ID. Its context holds field names and counts only, never submitted values.

### Errors

All errors use the standard envelope.

| Status | Code | When |
|---|---|---|
| 401 | `unauthenticated` | No session, expired session, or bearer token on an admin route |
| 403 | `forbidden` | Authenticated without the required grant (message `This action is unauthorized.`) |
| 404 | `not_found` | Unknown or non-public record, or a child belonging to another recipe. Model-not-found messages are replaced by `The requested resource was not found.`, so class names and IDs are not exposed. |
| 405 | `method_not_allowed` | Category writes and source deletion (no such routes) |
| 409 | `conflict` | Business conflicts (deleting a non-draft recipe or one with provenance; deleting a referenced ingredient), and any database integrity violation (SQLSTATE class 23), which uses the generic message `The request conflicts with existing related data.` |
| 422 | `validation_failed` | Field errors in `error.details` |

### Examples

The examples below are actual responses captured from the test environment.

`GET /api/v1/recipes/1` (public):

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Parippu Curry",
    "summary": null,
    "category": { "id": 4, "slug": "parippu", "name": "Parippu", "description": null, "display_order": 4 },
    "origin_label": null,
    "servings_label": "Serves 4",
    "base_servings": "4",
    "yield_basis": "source_stated",
    "prep_minutes": null,
    "cook_minutes": null,
    "total_minutes": null,
    "time_basis": { "preparation": "unknown", "cooking": "unknown", "total": "unknown" },
    "published_at": "2026-12-10T09:00:00.000000Z",
    "time_text": { "preparation": null, "cooking": null, "total": null },
    "ingredients": [
      {
        "id": 1, "order": 1, "name": "Red lentils", "ingredient": null,
        "original_quantity_text": "1/2", "original_unit_text": "cup",
        "quantity": { "kind": "exact", "value": "0.5", "upper_bound": null,
                      "unit": { "id": 1, "code": "cup", "label": "cup", "symbol": "cup" } },
        "preparation_note": null, "required_label": null
      },
      {
        "id": 2, "order": 2, "name": "Salt", "ingredient": null,
        "original_quantity_text": "to taste", "original_unit_text": null,
        "quantity": { "kind": "qualitative", "value": null, "upper_bound": null, "unit": null },
        "preparation_note": null, "required_label": null
      }
    ],
    "instructions": [ { "id": 1, "step": 1, "text": "Wash the lentils." } ],
    "sources": [ { "id": 1, "title": "Original page", "url": "https://example.test/parippu" } ]
  },
  "meta": { "api_version": "v1" }
}
```

The list response (`GET /api/v1/recipes?category=parippu`) returns the summary fields above, without `time_text`, `ingredients`, `instructions` or `sources`. It adds `links` (`first`, `last`, `prev`, `next`) and `meta.pagination` (`current_page`, `per_page`, `total`, `last_page`, `from`, `to`).

`POST /api/v1/admin/recipes` request:

```json
{
  "source_recipe_id": "DHA-001",
  "source_title": "Parippu Curry",
  "source_category_label": "Dhal",
  "category": "parippu",
  "source_yield_text": "Serves 4",
  "base_servings": 4,
  "yield_basis": "source_stated",
  "ingredients": [
    { "source_order": 1, "source_ingredient_name": "Red lentils", "original_quantity_text": "1/2",
      "original_unit_text": "cup", "quantity_kind": "exact", "quantity_value": 0.5, "parsed_unit_id": 1 },
    { "source_order": 2, "source_ingredient_name": "Salt", "original_quantity_text": "to taste", "quantity_kind": "qualitative" }
  ],
  "instructions": [ { "source_order": 1, "source_text": "Wash the lentils." } ],
  "sources": [ { "source_id": "SRC-001", "source_title": "Original page", "source_url": "https://example.test/parippu" } ]
}
```

The `201` response returns the full admin record:

- every recipe column, plus `category`;
- `validation_status: "unreviewed"` and `publication_status: "draft"`;
- `ingredients_count`, `instructions_count` and `sources_count`;
- the admin child representations: ingredient lines with all source fields, the `quantity` object and timestamps; instructions with `source_text` and `display_text`; sources with all provenance fields.

Validation error (`POST /api/v1/admin/recipes/1/ingredients` with `quantity_kind: "exact"` and no value):

```json
{
  "success": false,
  "error": {
    "code": "validation_failed",
    "message": "An exact quantity requires a quantity value.",
    "details": { "quantity_value": ["An exact quantity requires a quantity value."] }
  },
  "meta": { "api_version": "v1" },
  "request_id": "ab45876b-607d-45f8-98c5-25a95e0f8b4f"
}
```

### Not implemented in Step 3

- **Publication:** publish/unpublish, so no recipe can become public through the API yet.
- **Media:** recipe media and videos.
- **Public ingredient search:** `GET /api/v1/ingredients`, whose access level is TBD.
- **Ingredient metadata:** ingredient aliases and ingredient categories.
- **Units:** unit creation and conversion.
- **Servings:** serving scaling.
- **Customer features:** pantry and recommendations.
- **Recipe review:** the validation-review workflow.
- **Category administration:** category display-field edits (A-06).
- **Admin authentication:** admin login, MFA and admin session limits.
- **Data:** recipe import.

## Customer/catalog routes

| Method/path | Access | Purpose |
|---|---|---|
| `GET /api/v1/categories` | Public | List the six categories in configured order (**implemented in Step 3**). |
| `GET /api/v1/categories/{slug}` | Public | Category detail (**implemented in Step 3**). |
| `GET /api/v1/recipes` | Public | Paginated published recipes; category, search, and sort filters (**implemented in Step 3**). |
| `GET /api/v1/recipes/{recipe}` | Public | Published recipe detail with ingredients, ordered instructions and sources (**implemented in Step 3**; videos not implemented). |
| `GET /api/v1/recipes/{recipe}/videos` | Public | Optional separately paginated video list if volume requires it. |
| `GET /api/v1/ingredients` | Authenticated or public read, TBD | Ingredient search/autocomplete; do not expose admin-only metadata. **Not implemented:** access level is still TBD; Step 3 provides only the admin ingredient list. |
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

Do not invoke an external AI provider in this project phase. Define the response schema and request/correlation IDs so an approved later provider can be substituted without changing pantry domain behavior. File size/type, retention, and direct-vs-mediated upload are TBD.

## Admin routes

All routes below require admin authentication plus appropriate role/permission and resource-level authorization. Route names are indicative.

| Route group | Operations |
|---|---|
| `/api/v1/admin/dashboard` | `GET` approved aggregate metrics. |
| `/api/v1/admin/customers` | `GET` paginated/search, `GET` detail, and explicitly approved state/action routes. Avoid unrestricted customer deletion. |
| `/api/v1/admin/recipes` | List/search, create, read, update, archive/delete as approved, publish/unpublish. **Step 3 implements** list/search, create, read, update, archive, draft-only delete and nested ingredient-line/instruction/source management; publish/unpublish is not implemented. |
| `/api/v1/admin/ingredients` | CRUD, active/deactivate, approved alias management. **Step 3 implements** CRUD and active/inactive status; aliases are not implemented. |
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
| 401 | No valid authenticated session. |
| 403 | Authenticated but unauthorized. |
| 404 | Resource absent or intentionally concealed by policy. |
| 409 | Duplicate/state transition/version conflict. |
| 413 | Upload exceeds configured limit. |
| 415 | Unsupported content type. |
| 422 | Field validation or domain constraint errors. |
| 429 | Rate limit exceeded. |
| 500 | Generic internal error with request ID only. |

## API documentation/testing

Maintain a reviewed OpenAPI contract or equivalent generated documentation with auth, roles, validation, pagination, file upload constraints, and error responses. Add contract tests for critical customer/admin endpoints and negative authorization cases. Verify CORS/CSRF behavior in browser E2E tests against the selected deployment domains.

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
- Local browser/API examples should use `localhost` consistently. Production CORS origins and stateful domains are deferred until hosting selection. Sanctum SPA auth is cookie/session-based; do not document it as a bearer token. A CSRF cookie/bootstrap request is outside the versioned `/api/v1` resource namespace as documented by Sanctum.
- Specify authentication behavior for public browsing, guest recommendation, and private pantry explicitly.
- Add `Cache-Control` policy: public immutable catalogue assets may be cacheable; `/me`, admin, upload, recognition and signed media responses are private/no-store unless a carefully scoped policy is approved.
- Include rate-limit headers/retry behavior and correlation IDs. Use pagination limits and safe allow-listed sort fields; never pass user sort strings directly into SQL.
- Keep error bodies stable across Laravel validation, auth, policy, storage-provider and unexpected errors; distinguish 401/403/404/409/413/415/422/429/5xx without leaking internals.
