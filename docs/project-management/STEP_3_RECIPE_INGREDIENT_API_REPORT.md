# RasaLanka 2.0 — Step 3 Recipe and Ingredient API Report

**Status:** Implemented and verified locally. Not committed, not pushed, not CI-verified. Owner review pending.
**Branch:** `feature/step-3-recipe-ingredient-api`, created from Step 2 commit `53da3e3434d910afda9770979f69698a0cf08ba0`. The review branch `prepare-step-2-owner-review-bundle` is unchanged.
**Date:** 2026-12-10

## 1. Outcome

| Area | Result |
|---|---|
| Public catalog | Implemented: categories, published-recipe list and published-recipe detail |
| Catalog management | Implemented: recipes, ingredient lines, instructions, sources, canonical ingredients and a read-only unit list |
| Database | Uses the Step 2 schema unchanged. No migration was added or modified, and no records were imported. |
| Who can write | Deny-by-default (see section 4) |
| Tests | 108 tests, 741 assertions (SQLite); 3 opt-in PostgreSQL 18 tests, 39 assertions |

**Two decisions need the owner.** In a fresh database nobody can write through the API until both are made:

1. **Permission grants:** approve which admin roles receive `recipes.manage` and `ingredients.manage`.
2. **Admin login and MFA:** decide whether admin login and MFA (A-01) must exist before any grant is made.

**Other important limits:**

- **No publication:** no publish operation exists yet, so no recipe can become public through the API.
- **Frontend mismatch:** the customer frontend's existing API types do not match this API (section 9).

## 2. Endpoints implemented

**Public, no authentication, throttled at 120 requests per minute:**

| Method and path | Behaviour |
|---|---|
| `GET /api/v1/categories` | The six canonical categories from the database, in approved order, with published-recipe counts |
| `GET /api/v1/categories/{slug}` | One category |
| `GET /api/v1/recipes` | Published, non-archived recipes. Paginated (`page`, `per_page` ≤ 100), searchable (`q`), filterable (`category` slug), sortable (`sort=name\|newest`). |
| `GET /api/v1/recipes/{id}` | Published recipe detail: category, ordered ingredient lines with original wording and any parsed quantity, ordered instructions, and source title and URL. Other statuses return 404. |

**Admin.** These need a session and a permission grant, and are throttled at 60 requests per minute.

| Method and path | Behaviour |
|---|---|
| `GET /api/v1/admin/recipes` | All statuses, with filters and child counts |
| `POST /api/v1/admin/recipes` | Creates a draft recipe, optionally with its ingredient lines, instructions and sources, in one transaction |
| `GET`, `PATCH /api/v1/admin/recipes/{id}` | Read or partially update recipe-level fields |
| `POST /api/v1/admin/recipes/{id}/archive` | Archives a recipe. Repeating it is harmless. |
| `DELETE /api/v1/admin/recipes/{id}` | Deletes only draft recipes with no sources, media or reviews. Otherwise returns 409. |
| `GET`, `POST …/{id}/ingredients`; `PATCH`, `DELETE …/ingredients/{ingredient}` (line id) | Ingredient lines |
| `GET`, `POST …/{id}/instructions`; `PATCH`, `DELETE …/instructions/{instruction}` | Instructions |
| `GET`, `POST …/{id}/sources`; `PATCH …/sources/{source}` | Sources. There is no delete operation, so provenance is kept. |
| `GET /api/v1/admin/measurement-units` | Read-only list of units |
| `GET`, `POST /api/v1/admin/ingredients`; `GET`, `PATCH`, `DELETE …/{id}` | Canonical ingredients. A referenced ingredient cannot be deleted (409). |

**Not implemented:**

- publish/unpublish;
- media and videos;
- public `GET /ingredients`, because its access level is still TBD;
- ingredient aliases and ingredient categories;
- creating units and converting between units;
- serving scaling, pantry and recommendations;
- the recipe review workflow;
- category display edits;
- admin login and MFA;
- recipe import.

Full parameters, rules, examples and errors are in [API_DESIGN.md](../api/API_DESIGN.md#step-3-recipe-and-ingredient-api-implemented) and [openapi.yaml](../api/openapi.yaml).

## 3. How the requirements are met

**Categories:**

- **Fixed set:** the API reads the six categories from the database. Nothing is hard-coded in controllers.
- **No category writes:** create, rename and delete routes do not exist (405).
- **One category per recipe:** each recipe takes exactly one `category` slug. A `categories` list or a `category_id` is rejected.
- **Source labels kept:** a source label such as `Dhal`, `Jack` or `Polos` is stored verbatim in `source_category_label`.
- **Mapping is the caller's job:** the caller sends the canonical slug (`parippu`, `jackfruit`). The API does not map labels automatically.

**Original quantities:**

- **Stored as sent:** `original_quantity_text` and `original_unit_text` are saved exactly as sent. Only leading and trailing whitespace is trimmed, by Laravel's global middleware.
- **No default numbers:** `quantity_kind` defaults to `unparsed`, which carries no numbers.
- **Kind controls parsed values:** a number is accepted only for `exact` (a value) or `range` (a lower and an upper value). Any other kind with a parsed value, upper bound or unit is rejected.
- **Same rule in the database:** this matches the PostgreSQL CHECK constraint, so the rule now also holds in the SQLite tests. That closes Step 2 finding F4 at the application level.
- **Both versions returned:** responses always include the original wording and the parsed values side by side.

**Evidence for times and yield:** a number for preparation, cooking or total time, or for base servings, is rejected unless its evidence basis is something other than `unknown`.

**Ordering and provenance:**

- **Ordering:** ingredient lines and instructions keep `source_order`, which must be unique within a recipe, and are always returned in that order.
- **Sources:** sources must keep at least one identifying field, and URLs must use `http` or `https`.
- **Admin-only detail:** public responses show only the source title and URL. Workbook references, rights status and evidence notes stay admin-only.

**Safety:**

- **Transactions:** every write runs in a transaction and records an `admin_activity_logs` entry. The entry holds field names only, never values.
- **Safe 404 messages:** they no longer reveal model class names.
- **Safe conflicts:** database integrity violations return a generic 409.
- **Numeric IDs:** non-numeric IDs return 404 instead of a PostgreSQL error.
- **Search:** user input is matched literally, including `%` and `_`.
- **Sorting:** sort values come from a fixed allow-list.

## 4. Authentication and authorization

**Read access:** public reads need no authentication.

**Session requirement:** admin routes need the M1 Sanctum stateful session, including the 8-hour absolute-lifetime check. Bearer tokens are rejected.

**Gates:** two gates protect the admin routes, `manage-recipes` and `manage-ingredients`. A gate passes only when all of these are true:

1. the account status is `active`;
2. the role is an admin role (`roles.is_admin = true`; `customer` never qualifies);
3. the role holds the permission through `role_permissions`.

The permission keys are `recipes.manage` and `ingredients.manage`. No migration, seeder or code grants them, so every caller receives 403 until grants are inserted. Tests confirm this for all three admin roles.

**Unresolved: who may write.** The requirements say only authorized admins may write (A-04, A-05). They also require MFA for every admin (A-01, P3-07). The permission matrix is "proposed, not approved". Admin login and MFA are not implemented, so granting a permission today would let an admin write using only a customer-style session. That would bypass A-01. I did not decide the grants or the MFA prerequisite. The owner needs to approve:

- **Grants:** which roles receive which permission. SECURITY_REQUIREMENTS proposes Super Admin and Content Admin for recipe and ingredient CRUD.
- **MFA timing:** whether admin MFA and admin session limits must exist before any grant is inserted. I recommend yes.

**Known minor behaviour:** for an authenticated customer, an unknown admin recipe ID returns 404 rather than 403. Route-model binding runs before the gate. Recipe IDs are sequential, so this reveals almost nothing.

## 5. Files

**Created, 46 files (45 code and test files, plus this report):**

- **Controllers (8):** `api/app/Http/Controllers/Api/V1/{CategoryController,RecipeController}.php` and `.../Admin/{RecipeController,RecipeIngredientController,RecipeInstructionController,RecipeSourceController,IngredientController,MeasurementUnitController}.php`.
- **Requests (9):** `api/app/Http/Requests/Catalog/RecipeIndexRequest.php` and `.../Admin/{AdminRecipeIndexRequest,StoreRecipeRequest,UpdateRecipeRequest,RecipeIngredientLineRequest,RecipeInstructionRequest,RecipeSourceRequest,IngredientIndexRequest,IngredientRequest}.php`.
- **Resources (12):** `api/app/Http/Resources/Catalog/` (6) and `api/app/Http/Resources/Admin/` (6).
- **Validation (4):** `api/app/Validation/{RecipeFieldRules,RecipeIngredientLineRules,RecipeInstructionRules,RecipeSourceRules}.php`.
- **Query and support (4):** `api/app/Queries/RecipeListQuery.php` and `api/app/Support/{AdminActivity,CaseInsensitiveSearch,DecimalString}.php`.
- **Tests (8):** `api/tests/Concerns/InteractsWithCatalog.php` and `api/tests/Feature/{CategoryApiTest,PublicRecipeApiTest,AdminRecipeApiTest,AdminRecipeRelationshipApiTest,AdminIngredientApiTest,CatalogAuthorizationTest,PostgresCatalogIntegrationTest}.php`.
- **This report.**

**Modified, 10 files:**

| File | Change |
|---|---|
| `api/routes/api.php` | Step 3 routes. M1 routes are unchanged. |
| `api/bootstrap/app.php` | Safe 404 message for missing models; integrity violations become 409. The M1 error envelope is unchanged. |
| `api/app/Providers/AppServiceProvider.php` | Two gates; numeric-only route parameters |
| `api/app/Models/User.php` | `hasPermission()` |
| `api/app/Models/Permission.php` | Permission key constants |
| `api/app/Models/Recipe.php` | `published()` scope; ingredient lines ordered by `source_order` (Step 2 finding F6) |
| `api/app/Models/Ingredient.php` | `normalizeName()` |
| `docs/api/API_DESIGN.md` | Status lines; route tables marked implemented or not; new Step 3 section |
| `docs/api/openapi.yaml` | Version `0.2.0-step3`; catalog paths changed from contract-only to implemented; admin paths and schemas added |
| `docs/architecture/PROJECT_STRUCTURE.md` | Status and current API layout |

**Not modified:**

- Step 2 migrations, all migrations, and the M1 and Step 2 tests;
- `DATABASE_DESIGN.md`, because no clarification was needed;
- `FUNCTIONAL_REQUIREMENTS.md`;
- all frontend files;
- `.env`.

## 6. Verification

All checks were run on 2026-12-10 in the worktree `D:\Rasa_Lanka\.kilo\worktrees\sunrise-attempt\api`.

| Command | Result |
|---|---|
| `php vendor/bin/phpunit` (SQLite in memory, per `phpunit.xml`) | **OK**: 108 tests, 741 assertions. 3 skipped (the opt-in PostgreSQL class). |
| Step 3 classes only (`--filter` with the 7 new classes) | **OK**: 65 tests, 520 assertions (3 PostgreSQL tests skipped on SQLite) |
| M1 and Step 2 classes only | **OK**: 43 tests, 221 assertions. Same counts as before Step 3. |
| `DB_CONNECTION=pgsql RASALANKA_PG_INTEGRATION=1 php vendor/bin/phpunit --filter PostgresCatalogIntegrationTest` | **OK**: 3 tests, 39 assertions, on PostgreSQL 18.7 at `127.0.0.1:5433`, database `rasalanka`, as the runtime account `rasalanka_app` |
| PostgreSQL row counts before and after that run | Identical: 4 roles, 6 categories, 8 migrations, 0 rows in every other Step 2 table |
| `php artisan route:list --path=api/v1` | 36 routes: 9 from M1, 27 from Step 3 |
| `php vendor/bin/pint --test` | **Passed** |
| `composer validate --no-check-publish` | **Valid** |
| `openapi.yaml` structural check (separate scratch parser) | Parses as OpenAPI 3.1.0; 37 operations; all 236 `$ref`s resolve; no duplicate operation IDs; the documented paths match `route:list` exactly |
| `git diff --check` and a trailing-whitespace scan of new files | Clean |
| TypeScript and frontend checks | Not run, because no frontend files changed |

**About the PostgreSQL tests:**

- **Covered:** the full create, publish, search, detail and archive flow; the CHECK constraint (SQLSTATE `23514`); counts with relationship ordering; wildcard-safe case-insensitive search; ingredient duplicate and delete rules; and numeric-ID handling.
- **No migrations:** they never migrate. They run inside transactions that are rolled back.
- **Limited account:** `rasalanka_app` does not own any table, so it cannot drop or alter the schema.
- **Side effect:** sequence counters advanced, but no rows changed.
- **Not run:** the normal suite was not run against PostgreSQL, because its `RefreshDatabase` would run `migrate:fresh`.

## 7. Database changes

**None.** No migration was created, modified or run, and no rows were inserted or deleted outside rolled-back test transactions. PostgreSQL 19 was not used.

No schema gap blocked this step. These limits do exist:

- `recipes` has no slug column, so public recipe URLs use numeric IDs.
- `measurement_units` has no approved catalog, so units are read-only.
- `source_recipe_id` uniqueness is enforced only in the application, not by a database index.

None of these requires a schema change for Step 3.

## 8. Remaining issues

1. **Owner decision on grants and the admin MFA prerequisite** (section 4). Without it, writes stay closed in every real environment.
2. **No publish workflow.** The public endpoints will return no recipes until publication is implemented and approved content exists. Publication rights and expert review remain gated by Phase 2.
3. **Dhal → Parippu.** Data documents still list this mapping as gated by R-13, while the Step 3 brief states that Dhal maps to Parippu. The API stores whatever category the caller sends and keeps the source label, so this needs resolving before any import, not before this API.
4. **Instruction reordering** needs two PATCH calls, through a free order number, because orders must be unique.
5. **Not run against PostgreSQL:** the full SQLite suite is not run against PostgreSQL, because no disposable PostgreSQL database is available (the migrator has no `CREATEDB`).
6. **No remote CI:** the CI workflow has not run on these changes.

## 9. Frontend notes

No frontend file was changed. The customer app (`apps/customer/src`) has two kinds of recipe data access:

- **Local mock data:** `services/mockRecipeService.ts` holds the recipe fixtures and labels itself as the single replacement point.
- **Unused API clients:** `services/api/{recipeApiService,categoryApiService,ingredientApiService}.ts` and `types/{apiRecipes,apiIngredients}.ts`.

**The clients don't match this API.** They expect `/recipe-categories`, `/ingredient-categories` and public `/ingredients`, plus fields such as `recipe_code`, `per_person_quantity_*`, `expert_approved_quantity` and `data_quality_issues`. None of these exist in the Step 2 schema or the reviewed OpenAPI contract. The API follows `openapi.yaml`.

**A later integration milestone** should:

- replace the mock recipes with `GET /api/v1/recipes` and `GET /api/v1/recipes/{id}`;
- replace category data with `GET /api/v1/categories`;
- rewrite the frontend API types from `openapi.yaml`.

## 10. Recommended next milestone

**Admin authentication and authorization:** admin login, mandatory MFA, admin session limits, and the owner-approved permission grants. These are what make the Step 3 write API usable safely. A recipe publish/unpublish workflow with A-10 visibility rules could follow, then the frontend integration in section 9.

Step 3 stops here for owner review. No recipe data was imported, no AI work was started, and no further milestone was begun.
