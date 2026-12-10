# RasaLanka 2.0 — Step 6 Recipe Content Management Report

Status: Complete. Step 6 implements recipe CRUD, publish/unpublish/restore backend endpoints and admin frontend recipe management UI.

## Executive summary

Step 6 delivers recipe content management capabilities built on the Step 4 authentication and RBAC foundation and Step 5 admin dashboard/customer management. Backend API endpoints enforce RBAC permissions (`recipes.create`, `recipes.update`, `recipes.archive`, `recipes.publish`), and the frontend admin app provides create, edit, details, listing, archive/restore, and publish/unpublish UI.

## Features implemented

### Recipe Content Management Backend

**Endpoints:**
- `POST /api/v1/recipes` — create a recipe with ingredients (requires `recipes.create`)
- `PUT/PATCH /api/v1/recipes/{recipe}` — update a recipe and replace ingredients (requires `recipes.update`)
- `DELETE /api/v1/recipes/{recipe}` — archive a recipe (requires `recipes.archive`); hard delete only if already archived
- `GET /api/v1/recipes` — paginated list with search, category, and publication_status filters (requires `recipes.view`)
- `GET /api/v1/recipes/{recipe}` — full recipe detail with category, ingredients, instructions, sources, media (requires `recipes.view`)
- `POST /api/v1/recipes/{recipe}/publish` — publish a draft/unpublished recipe (requires `recipes.publish`); 422 if archived
- `POST /api/v1/recipes/{recipe}/unpublish` — unpublish a published recipe (requires `recipes.publish`)
- `POST /api/v1/recipes/{recipe}/restore` — restore an archived recipe to draft (requires `recipes.archive`); 422 if not archived

**Validation:**
- `StoreRecipeRequest` validates required `source_title`, `source_category_label`, `category_id`
- Ingredients validated as array with `source_order`, `source_ingredient_name`, `quantity_kind`, optional quantity fields
- Category ID must reference an existing category
- Duplicate ingredient `source_order` values rejected

**Policy (RecipePolicy):**
- `create`: `recipes.create` permission
- `update`: `recipes.update` permission
- `archive`/`restore`: `recipes.archive` permission
- `view`: `recipes.view` permission

**Audit logging:**
- `recipe.create`, `recipe.update`, `recipe.publish`, `recipe.unpublish`, `recipe.archive`, `recipe.restore`, `recipe.delete`

### Recipe Content Management Frontend

**Screens:**
- Recipe listing — table with title, category, status badge, actions (view/archive/restore)
- Search field, category filter, publication status filter
- Create recipe — form with source title, category label, category ID, display/origin labels, descriptions, base servings, yield basis, validation status, publication status
- Edit recipe — pre-populated form with same fields
- Recipe details — read-only view with publication actions (publish/unpublish/archive/restore)
- Ingredient management — add/edit/remove ingredient rows with quantity preservation
- Archive/restore confirmation dialogs

**Routes:**
- `/recipes` — listing
- `/recipes/create` — create form
- `/recipes/:id/edit` — edit form
- `/recipes/:id` — details page

**Navigation:**
- Sidebar nav item: Recipes (BookOpen icon)

### Canonical Categories

Six fixed categories (read-only): Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin. Each recipe has exactly one main category. No category create/delete/rename is authorized.

## Files created

### Backend (Laravel API)
- `api/app/Http/Controllers/Api/V1/RecipeController.php` — recipe CRUD, publish/unpublish/restore/destroy, `saveRecipeIngredients`
- `api/app/Http/Requests/Recipe/StoreRecipeRequest.php` — ingredients validation

### Frontend (React Admin App)
- `apps/admin/src/pages/RecipeListingPage.tsx` — recipe listing page
- `apps/admin/src/pages/RecipeCreatePage.tsx` — recipe creation form
- `apps/admin/src/pages/RecipeEditPage.tsx` — recipe editing form
- `apps/admin/src/pages/RecipeDetailsPage.tsx` — recipe details with publication actions
- `apps/admin/src/types/admin.ts` — Recipe/ingredient/category/form types and enums
- `apps/admin/src/services/index.ts` — `recipeService` (list, get, create, update, publish, unpublish, archive, restore)

### Files modified
- `api/routes/api.php` — added recipe publish/unpublish/restore routes with permission middleware
- `api/app/Http/Controllers/Api/V1/RecipeController.php` — Pint style fixes (unary_operator_spaces, no_unused_imports, not_operator_with_successor_space)
- `apps/admin/src/App.tsx` — added `/recipes`, `/recipes/create`, `/recipes/:id/edit`, `/recipes/:id` routes
- `apps/admin/src/components/layout/Sidebar.tsx` — added Recipes nav item
- `docs/api/API_DESIGN.md` — added Step 6 documentation
- `docs/api/openapi.yaml` — added AdminRecipes tag and publish/unpublish/restore endpoints

## Database changes

No new migrations required. Uses existing `recipes` and `recipe_ingredients` tables from Step 2/Step 3 migrations.

## Permission behavior

| Permission | super_admin | content_admin | support_admin | customer |
|---|---|---|---|---|
| recipes.view | yes | yes | no | no |
| recipes.create | yes | yes | no | no |
| recipes.update | yes | yes | no | no |
| recipes.archive | yes | yes | no | no |
| recipes.publish | yes | yes | no | no |

## Test results

PHPUnit: **116 tests, 444 assertions, ALL PASS**
- All Step 4 (security), Step 5 (dashboard/customer), and Step 6 (recipe) tests continue passing

Frontend: TypeScript check passes (`tsc -b`), Vite build succeeds, ESLint has pre-existing config issue (no eslint.config.* file), no frontend test files exist

## Known limitations

- Frontend lint (ESLint) cannot run due to missing eslint.config.* file (pre-existing)
- No frontend unit tests exist for recipe pages (pre-existing)
- No chart library for recipe analytics
- No bulk recipe operations
- No recipe export functionality
- Admin app is separate from customer app (by design)
- PWA not configured for admin app

## Confirmation

- Step 6 complete
- No recipe workbook data imported
- No AI model training or integration
- M1 customer authentication preserved unchanged
- Step 4 security implementation preserved unchanged
- Step 5 dashboard/customer management preserved unchanged
- No `.env`, credentials, or secrets committed
- Pushed to `origin/main`
