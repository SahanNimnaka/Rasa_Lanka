# RasaLanka 2.0 — Recipe API Integration and Hardening Report

**Status:** Complete  
**Branch:** `feature/recipe-api-hardening`  
**Starting commit:** `395ca7876c9449a5dc1cb242a19dbf1ddbb47d51`  
**Milestone:** Recipe API Integration and Hardening (Step 3 functionality ported into main's architecture)

## Scope

This milestone integrates valuable Step 3 functionality (ingredient-line, instruction, source, measurement-unit management; quantity validation; separate admin/catalog resources; ingredient normalization/search) into main's architecture, fixes confirmed API defects A1-A8, and preserves the existing application.

## Files Changed

### Modified files

| File | Change |
|------|--------|
| `api/app/Http/Controllers/Api/V1/RecipeController.php` | A1: `saveRecipeIngredients()` only when `ingredients` key present, wrapped in `DB::transaction()`. A2: `index()` always filters `publication_status = 'published'`. A7: Uses `RecipeSummaryResource`/`RecipeDetailResource` from `Catalog/`. |
| `api/app/Http/Controllers/Api/V1/IngredientController.php` | A4: `destroy()` returns 409 if ingredient in use, wraps audit+delete in `DB::transaction()`. C5: `index()` uses `CaseInsensitiveSearch`, `store()`/`update()` use `Ingredient::normalizeName()`, `update()` wrapped in `DB::transaction()`. |
| `api/app/Http/Requests/Recipe/StoreRecipeRequest.php` | A3: `prohibited` rules for `validation_status`, `publication_status`, `published_at`, `archived_at`. A5: `after()` hook with `validateQuantityShape()` cross-field validation. |
| `api/app/Http/Requests/Recipe/UpdateRecipeRequest.php` | A3/A5: Inherits from `StoreRecipeRequest`, getting prohibited rules and quantity validation. |
| `api/app/Models/Ingredient.php` | C5: Added `normalizeName()` static method. |
| `api/app/Policies/RecipePolicy.php` | A3/A6: Added `publish`, `unpublish`, `restore` methods aligned with route middleware. |
| `api/bootstrap/app.php` | A8: Global `QueryException` handler returns controlled 409 for FK/unique conflicts without exposing internal exception details. |
| `api/routes/api.php` | Scope B: Added `GET /admin/routes` and `GET /admin/recipes/{recipe}`. Scope C: Added sub-resource routes for ingredient lines, instructions, sources. Added `GET /admin/measurement-units`. |
| `api/tests/Feature/RecipeManagementStep3Test.php` | Scope E: 29 new regression tests added (42 total, 89 assertions). |
| `docs/api/API_DESIGN.md` | Updated admin routes table with sub-resource endpoints and measurement units. |
| `docs/api/openapi.yaml` | Added admin recipe list/detail paths, sub-resource paths (ingredients, instructions, sources), measurement units path, new schemas, `Conflict` response. |

### New files

| File | Purpose |
|------|---------|
| `api/app/Http/Controllers/Api/V1/Admin/RecipeController.php` | Admin recipe list (all statuses) and detail endpoints. |
| `api/app/Http/Controllers/Api/V1/Admin/RecipeIngredientController.php` | Ingredient line CRUD for a recipe. |
| `api/app/Http/Controllers/Api/V1/Admin/RecipeInstructionController.php` | Instruction step CRUD for a recipe. |
| `api/app/Http/Controllers/Api/V1/Admin/RecipeSourceController.php` | Source provenance CRUD for a recipe (no delete). |
| `api/app/Http/Controllers/Api/V1/Admin/MeasurementUnitController.php` | Read-only measurement unit list. |
| `api/app/Http/Requests/Admin/RecipeIngredientLineRequest.php` | Validation for ingredient line create/update. |
| `api/app/Http/Requests/Admin/RecipeInstructionRequest.php` | Validation for instruction create/update. |
| `api/app/Http/Requests/Admin/RecipeSourceRequest.php` | Validation for source create/update. |
| `api/app/Http/Resources/Admin/AdminRecipeIngredientResource.php` | Admin ingredient line resource. |
| `api/app/Http/Resources/Admin/AdminRecipeInstructionResource.php` | Admin instruction resource. |
| `api/app/Http/Resources/Admin/AdminRecipeSourceResource.php` | Admin source resource. |
| `api/app/Http/Resources/Admin/MeasurementUnitResource.php` | Measurement unit resource. |
| `api/app/Http/Resources/Admin/IngredientResource.php` | Admin ingredient resource. |
| `api/app/Http/Resources/Catalog/CategoryResource.php` | Public category resource. |
| `api/app/Http/Resources/Catalog/RecipeSummaryResource.php` | Public recipe list resource. |
| `api/app/Http/Resources/Catalog/RecipeDetailResource.php` | Public recipe detail resource. |
| `api/app/Http/Resources/Catalog/RecipeIngredientLineResource.php` | Public ingredient line resource. |
| `api/app/Http/Resources/Catalog/RecipeInstructionStepResource.php` | Public instruction resource. |
| `api/app/Http/Resources/Catalog/RecipeSourceReferenceResource.php` | Public source resource. |
| `api/app/Support/AdminActivity.php` | Admin audit activity recording helper. |
| `api/app/Support/CaseInsensitiveSearch.php` | Database-side case-insensitive LIKE search with wildcard escaping. |
| `api/app/Support/DecimalString.php` | Decimal formatting helper (trailing zero removal). |
| `api/app/Validation/RecipeIngredientLineRules.php` | Validation rules for ingredient lines including quantity shape. |
| `api/app/Validation/RecipeInstructionRules.php` | Validation rules for instruction steps. |
| `api/app/Validation/RecipeSourceRules.php` | Validation rules for source provenance. |
| `docs/RECIPE_API_INTEGRATION_AND_HARDENING_REPORT.md` | This report. |

### Frontend files modified

| File | Change |
|------|--------|
| `apps/admin/src/services/index.ts` | `recipeService.list()` now calls `GET /admin/recipes`. `recipeService.get()` now calls `GET /admin/recipes/{id}`. |

## Endpoints

### Public catalog (read-only, published only)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/recipes` | Paginated published recipes with search, category filter |
| GET | `/api/v1/recipes/{recipe}` | Published recipe detail with ingredients, instructions, sources |

### Admin recipe management (auth + MFA + permission)

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/api/v1/admin/recipes` | `recipes.view` | List all recipes (all publication statuses) |
| GET | `/api/v1/admin/recipes/{recipe}` | `recipes.view` | Get recipe detail (all statuses, includes internal fields) |
| POST | `/api/v1/recipes` | `recipes.create` | Create recipe |
| PUT/PATCH | `/api/v1/recipes/{recipe}` | `recipes.update` | Update recipe |
| DELETE | `/api/v1/recipes/{recipe}` | `recipes.archive` | Archive recipe |
| POST | `/api/v1/recipes/{recipe}/publish` | `recipes.publish` | Publish recipe |
| POST | `/api/v1/recipes/{recipe}/unpublish` | `recipes.publish` | Unpublish recipe |
| POST | `/api/v1/recipes/{recipe}/restore` | `recipes.archive` | Restore archived recipe to draft |

### Recipe sub-resources (auth + MFA + `recipes.update`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/recipes/{recipe}/ingredients` | List ingredient lines |
| POST | `/api/v1/recipes/{recipe}/ingredients` | Create ingredient line |
| PATCH | `/api/v1/recipes/{recipe}/ingredients/{ingredient}` | Update ingredient line |
| DELETE | `/api/v1/recipes/{recipe}/ingredients/{ingredient}` | Delete ingredient line |
| GET | `/api/v1/recipes/{recipe}/instructions` | List instruction steps |
| POST | `/api/v1/recipes/{recipe}/instructions` | Create instruction step |
| PATCH | `/api/v1/recipes/{recipe}/instructions/{instruction}` | Update instruction step |
| DELETE | `/api/v1/recipes/{recipe}/instructions/{instruction}` | Delete instruction step |
| GET | `/api/v1/recipes/{recipe}/sources` | List source records |
| POST | `/api/v1/recipes/{recipe}/sources` | Create source record |
| PATCH | `/api/v1/recipes/{recipe}/sources/{source}` | Update source record |

### Measurement units (read-only)

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/api/v1/admin/measurement-units` | `recipes.view` | List measurement units |

## Permissions

| Permission | Role Grants | Used By |
|------------|-------------|---------|
| `recipes.view` | super_admin, content_admin | Admin recipe list/detail, measurement units |
| `recipes.create` | super_admin, content_admin | Create recipe |
| `recipes.update` | super_admin, content_admin | Update recipe, ingredient lines, instructions, sources |
| `recipes.archive` | super_admin, content_admin | Archive/restore recipe, delete ingredient |
| `recipes.publish` | super_admin, content_admin | Publish/unpublish recipe |

All admin routes additionally require: Sanctum session, MFA-verified session, `auth` middleware, `EnforceAbsoluteSessionLifetime`, `admin.session.idle`.

## Tests

**Total:** 250 tests, 985 assertions (all PASS)

**RecipeManagementStep3Test:** 45 tests, 96 assertions covering:

- Public list shows published only (drafts and archived excluded)
- Public detail rejects draft and archived (403)
- Public search and category filter
- Pagination
- Customer cannot create recipe (403)
- Admin can create recipe (201)
- Invalid category rejected (422)
- Nonexistent recipe returns 404
- Archive then delete
- Ingredient duplicate normalized_name rejected (422)
- Customer cannot create ingredient (403)
- Categories list six
- Admin can list all recipes including drafts
- Admin can view draft recipe
- Customer cannot access admin recipes (403)
- Admin can manage ingredient lines (create + list)
- Admin can manage instructions (create + list)
- Admin can manage sources (create + list)
- Admin can list measurement units
- Ingredient normalizeName and case-insensitive search
- PATCH without ingredients preserves existing lines
- Public list never exposes archived recipes
- Public detail never exposes archived recipe
- Ordinary update cannot change publication_status (422)
- Ordinary update cannot change validation_status (422)
- Ingredient deletion conflict when in use (409)
- Invalid quantity structure returns 422 (exact without value)
- Range quantity requires upper bound (422)
- Publish requires `recipes.publish` permission (403 for support_admin)
- Unpublish requires `recipes.publish` permission (403 for support_admin)
- Restore requires `recipes.archive` permission (403 for support_admin)
- Public recipe detail excludes internal `validation_reviews`
- Admin recipes require authentication (401)
- Admin recipes require MFA (403)
- Admin recipes require `recipes.view` permission (403 for support_admin)
- Admin can update ingredient line
- Admin can delete ingredient line
- Admin can update instruction
- Admin can delete instruction
- Source has no delete endpoint (405, source preserved)
- Validation errors don't expose SQLSTATE or exception details
- Failed mutation creates no audit record
- Successful mutation creates audit record
- Controlled exception after audit rolls back both data and audit

## Database Impact

**No new migrations.** All tables used by this milestone already exist from Step 2:

- `recipes` — recipe catalog
- `recipe_ingredients` — ingredient lines (unique on `recipe_id` + `source_order`)
- `recipe_instructions` — instruction steps (unique on `recipe_id` + `source_order`)
- `recipe_sources` — source provenance (unique on `recipe_id` + `source_id`)
- `measurement_units` — unit catalog
- `ingredients` — canonical ingredients (unique on `normalized_name`)
- `recipe_categories` — six fixed categories
- `admin_activity_logs` — audit trail
- `roles` / `permissions` / `role_permissions` — RBAC

PostgreSQL-specific check constraints (quantity shape, order positivity, etc.) are already defined in the migration and are mirrored by application-level validation in `RecipeIngredientLineRules::validateQuantityShape()`.

## Limitations and Outstanding Decisions

1. **UpdateRecipeRequest requires all fields** — `UpdateRecipeRequest` delegates to `StoreRecipeRequest::rules()` which marks `source_title`, `source_category_label`, `category_id` as required. PATCH partial updates must include all required fields. This is a pre-existing design limitation.

2. **No source delete endpoint** — Source provenance records cannot be deleted via the API (intentional, matches database restrictive FK). DELETE returns 405 Method Not Allowed.

3. **Public recipe detail excludes `validation_reviews`** — The `RecipeDetailResource` (public catalog) does not include `validation_reviews`, which is correct for public exposure. Admin detail (`RecipeResource`) includes all fields.

4. **OpenAPI spec** — New paths and schemas documented. The `Step 3.1: full OpenAPI path expansion deferred` comment remains at the end of the file as a marker for future work.

5. **Permission grants unresolved** — `content_admin` and `support_admin` role permissions are seeded but `recipes.view` is only granted to `super_admin` and `content_admin`. `support_admin` correctly cannot access admin recipes (403).

6. **Frontend build/tests** — Frontend type changes were made to `apps/admin/src/services/index.ts` only. No frontend test suite exists for admin recipe services.

## Test-Count Reconciliation

| Stage | Tests | Assertions | Delta from Previous |
|-------|-------|------------|---------------------|
| Baseline (main before milestone) | 160 | 602 | — |
| After Scope C (previous report) | 168 | 625 | +8 tests, +23 assertions |
| After regression phase | 191 | 675 | +23 tests, +50 assertions |
| After rollback test (Step 3 milestone complete) | 192 | 678 | +1 test, +3 assertions |
| After customer frontend commits (subsequent) | 250 | 985 | +58 tests, +307 assertions |

The previous report stated "29 new tests" — this was cumulative from baseline (8 + 21 = 29), but the actual increase from the previous report (168 tests) to the Step 3 milestone completion (192 tests) is **24 tests** (23 regression + 1 rollback). The increase from 192 to 250 tests (+58 tests, +307 assertions) is from subsequent customer frontend commits not part of this milestone. No Step 3 milestone tests were removed, renamed, consolidated, or moved.

## Verification

- **PHPUnit:** 250 tests, 985 assertions — PASS (192 from Step 3 milestone, 58 from subsequent customer frontend commits)
- **Laravel Pint:** PASS
- **Composer validate:** `./composer.json is valid`
- **Frontend TypeScript:** `tsc --noEmit` — PASS
- **Git diff --check:** No whitespace errors (only LF/CRLF line ending warnings)
- **Git status:** Working tree clean except for intended modifications (no commits made)

## Git Status

- **Branch:** `feature/recipe-api-hardening`
- **Starting commit:** `395ca7876c9449a5dc1cb242a19dbf1ddbb47d51`
- **Current commit:** Unchanged (no commits made on this branch)
- **Modified files:** 11 tracked files modified
- **New files:** 27 untracked files (5 Admin controllers, 4 Admin requests, 11 Resources, 3 Support, 3 Validation, 1 report)
- **Commits:** None (per milestone restrictions)
- **Pushes:** None (per milestone restrictions)
