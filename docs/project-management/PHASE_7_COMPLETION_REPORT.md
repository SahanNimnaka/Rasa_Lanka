# Phase 7 Completion Report — Laravel Backend Integration/Security Audit

## Scope
Phase 7 completed the Laravel backend integration and security audit for the Flutter customer mobile app, covering mobile authentication, customer pantry management, and customer ingredient image upload.

## Changes Made

### Authentication
- **`api/app/Http/Controllers/Api/V1/MobileAuthController.php`** (new)
  - `login()`: authenticates via `web` guard, requires verified email, issues a Sanctum personal access token (`createToken('mobile')`), returns `access_token`, `token_type: Bearer`, and `user` resource
  - `register()`: creates a customer account (`role = customer`), sends email verification, returns `UserResource` with 201 status
  - `logout()`: revokes the current access token via `currentAccessToken()->delete()`
- **`api/app/Http/Controllers/Api/V1/AuthController.php`**: `logout()` now revokes `currentAccessToken()` (bearer token logout support)
- **`api/app/Http/Middleware/EnforceAbsoluteSessionLifetime.php`**: skips absolute session lifetime enforcement for bearer-token requests (`auth:sanctum` guard)
- **`api/app/Models/User.php`**: added `HasApiTokens` trait

### Pantry
- **`api/app/Models/PantryEntry.php`** (new): model with `$fillable` (`user_id`, `ingredient_id`, `unit_id`, `quantity`, `notes`), casts (`quantity` as decimal), relationships (`ingredient`, `unit`, `user`)
- **`api/app/Http/Controllers/Api/V1/Customer/PantryController.php`** (new): `index()` (paginated, scoped by user), `store()` (upsert keyed on `user_id + ingredient_id`), `update()` (ownership check), `destroy()` (ownership check)
- **`api/database/migrations/2026_12_11_000000_create_pantry_entries_table.php`** (new): `pantry_entries` table with FKs to `users`, `ingredients`, `measurement_units`
- **`api/app/Http/Resources/Customer/PantryEntryResource.php`** (new): resource exposing `id`, `user_id`, `ingredient_id`, `unit_id`, `quantity`, `notes`, `ingredient`, `unit`, `created_at`, `updated_at`

### Ingredient Images
- **`api/app/Models/IngredientImage.php`** (new): model with `$fillable` (`user_id`, `ingredient_id`, `image_path`, `is_primary`), relationships (`ingredient`, `user`)
- **`api/app/Http/Controllers/Api/V1/Customer/IngredientImageController.php`** (new): `store()` (validates image file, stores on public disk, demotes existing primary), `destroy()` (ownership check, deletes file from disk)
- **`api/database/migrations/2026_12_11_000001_create_ingredient_images_table.php`** (new): `ingredient_images` table with FKs to `users` and `ingredients`
- **`api/app/Http/Resources/Customer/IngredientImageResource.php`** (new): resource exposing `id`, `user_id`, `ingredient_id`, `image_path`, `is_primary`, `ingredient`, `created_at`, `updated_at`

### Routes (`api/routes/api.php`)
- `POST /api/v1/auth/mobile/login` → `MobileAuthController@login`
- `POST /api/v1/auth/mobile/register` → `MobileAuthController@register` (throttled: 10/min)
- `POST /api/v1/auth/mobile/logout` → `MobileAuthController@logout` (auth:sanctum)
- `GET /api/v1/me/ingredients` → `CustomerPantryController@index`
- `POST /api/v1/me/ingredients` → `CustomerPantryController@store`
- `PATCH /api/v1/me/ingredients/{entry}` → `CustomerPantryController@update`
- `DELETE /api/v1/me/ingredients/{entry}` → `CustomerPantryController@destroy`
- `POST /api/v1/me/ingredient-images` → `CustomerIngredientImageController@store`
- `DELETE /api/v1/me/ingredient-images/{image}` → `CustomerIngredientImageController@destroy`

### Tests (all new, all passing)
- **`api/tests/Feature/MobileAuthenticationTest.php`**: login success, login unverified email (403), login invalid credentials, register success, register verification email sent, logout success, logout without token (401)
- **`api/tests/Feature/CustomerPantryApiTest.php`**: add ingredient, list own entries, only own entries, update entry, cannot update another user's entry, delete entry, requires authentication
- **`api/tests/Feature/CustomerIngredientImageApiTest.php`**: upload image, upload validates file type/size, cannot upload for another user's ingredient (ownership), delete own image, cannot delete another user's image, requires authentication
- **`api/tests/Feature/BearerTokenAuthenticationTest.php`**: bearer token exempt from absolute session lifetime, session auth still enforced

### Documentation
- **`docs/api/openapi.yaml`**: added `MobileAuth`, `CustomerPantry`, `CustomerIngredientImage` tags; `bearerToken` security scheme; paths for all 10 new endpoints; schemas: `MobileLoginRequest`, `MobileLoginResponse`, `MobileRegisterRequest`, `PantryEntryRequest`, `PantryEntryUpdateRequest`, `PantryEntryItemResponse`, `PantryEntryCollectionResponse`, `IngredientImageUploadRequest`, `IngredientImageItemResponse`

## Test Results
- Full Laravel suite: **227 passed, 2 failed** (both pre-existing failures in `DatabaseMigrationRollbackTest.php` due to hardcoded `--step` counts; not fixed per restriction)
- All 4 new feature test files: **all passing**

## Known Limitations / Deferred
- Android release build: blocked (missing Android SDK cmdline-tools, unknown Gradle license status)
- iOS build: not validatable (Windows, no Xcode)
- Live API integration testing: no backend server available
- "Chicken stock or water" ingredient: no suitable photo found (0/9 missing recipes have dedicated photos)
- 2 `DatabaseMigrationRollbackTest` failures: pre-existing, cannot fix per restriction (no test modifications)

## Push Readiness
**NOT READY** — pre-existing 2 PHPUnit test failures (migration step-count regression from commit `143ec03`), plus Android/iOS build cannot be validated in this environment.
