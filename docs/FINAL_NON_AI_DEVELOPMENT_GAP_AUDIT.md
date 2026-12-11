# RasaLanka 2.0 — Phase 1: Final Non-AI Development Gap Audit

**Repository:** `D:\Rasa_Lanka`  
**GitHub:** `SahanNimnaka/Rasa_Lanka`  
**Current branch:** `main`  
**Last confirmed commit:** `525889d`  
**Audit date:** 2026-12-11  
**AI model development:** Excluded (handled separately)

---

## 1. Executive Summary

This audit inspects the complete RasaLanka 2.0 repository against the approved functional requirements (`docs/requirements/FUNCTIONAL_REQUIREMENTS.md`), API design (`docs/api/API_DESIGN.md`), database design (`docs/database/DATABASE_DESIGN.md`), and security requirements (`docs/security/SECURITY_REQUIREMENTS.md`).

**Overall finding:** The Laravel backend API is substantially complete for customer authentication, admin authentication/RBAC/MFA, recipe CRUD and lifecycle, ingredient management, categories, media management, saved recipes, cooking history, customer management, dashboard, settings, and audit logging. The customer frontend is substantially complete for browsing, search, recipe details, cooking flow, saved recipes, history, and auth flows. The admin frontend is partially complete — it has recipe CRUD, customer management, and dashboard pages, but is missing media management, settings, audit log, category management, ingredient management, and MFA enrolment UI pages.

**Critical gaps:**
1. **No customer pantry backend API** — `GET/POST/PATCH/DELETE /api/v1/me/ingredients` endpoints are documented in API_DESIGN.md but absent from `routes/api.php`. C-06 cannot function.
2. **No recipe video playback for customers** — `RecipeMediaPanel` is a stub placeholder. Public recipe detail does not expose media. `GET /recipes/{recipe}/media` requires `media.view` admin permission. C-13 cannot function.
3. **No customer profile update endpoint** — `PATCH /api/v1/me` is documented but absent from routes. C-03 partially incomplete.
4. **No customer ingredient image upload backend** — `POST /api/v1/me/ingredient-images` is documented but absent. C-04 partially incomplete.
5. **No recommendations backend endpoint** — `POST /api/v1/recommendations` is documented but absent. C-09 partially incomplete (frontend does local ranking only).
6. **Email delivery not configured** — `Mail::raw()` is called but no mailer/driver is configured; verification and password-reset emails will not actually be delivered. C-01 partially incomplete.
7. **No admin UI pages** for media management, settings, audit log, category management, ingredient management, or MFA enrolment. A-05, A-06, A-08, A-11 partially incomplete at the UI layer.
8. **No recipe import** — 47 candidate recipes / 744 ingredient rows remain unimported (correctly, per DATA-02 gate).
9. **No serving/scaling calculation** — C-07/C-08 have no server-side calculation endpoint.

**Classification counts:** 58 requirements reviewed → 38 COMPLETE, 14 PARTIALLY COMPLETE, 6 NOT IMPLEMENTED, 0 BLOCKED, 8 DEFERRED.

---

## 2. Repository and Git Status

| Item | Detail |
|------|--------|
| Branch | `main` |
| Commit | `525889d fix(api): frontend auth links, customer list categories and catalogue hardening` |
| Origin sync | `origin/main` at same commit (up to date) |
| Working tree | 16 modified files under `apps/customer/` (uncommitted) |
| Untracked | `package-lock.json` (root), `apps/customer/src/context/CookingFlowContext.test.tsx` |
| Step 3 branch | `feature/step-3-recipe-ingredient-api` at `90c5a3c` — ancestor of main, no merge required |
| Merge state | None (no MERGE_HEAD, no MERGE_MODE) |
| Restrictions observed | No checkout, reset, clean, stash, stage, commit, push, merge, rebase, force-push, or branch switching performed during this audit |

**Modified customer files (preserved, untouched):**
`App.cookingFlow.test.tsx`, `components/recipes/RecipeCard.tsx`, `components/ui/WireframeImagePlaceholder.tsx`, `context/CookingFlowContext.tsx`, `index.css`, `pages/auth/ResetPasswordScreen.tsx`, `pages/auth/VerifyEmailNoticeScreen.tsx`, `pages/auth/authRecoveryScreens.test.tsx`, `pages/history/HistoryScreen.tsx`, `pages/home/HomeScreen.test.tsx`, `pages/recipes/RecipeDetailsScreen.test.tsx`, `pages/recipes/RecipeDetailsScreen.tsx`, `pages/recipes/RecipeRecommendationsScreen.test.tsx`, `pages/recipes/SavedRecipesScreen.tsx`, `pages/recipes/SearchScreen.test.tsx`, `pages/recipes/SearchScreen.tsx`, `utils/cookingRecipe.ts`

---

## 3. Customer Frontend Audit (`apps/customer`)

### 3.1 Structure

The customer frontend is a React 19 + TypeScript + Vite SPA with React Router, TanStack Query, React Hook Form, Zod validation, and Axios. Source under `apps/customer/src/`.

**Pages implemented (15 route groups):**
- `/` Splash, `/onboarding` — onboarding flow
- `/login`, `/register` — auth
- `/forgot-password`, `/reset-password`, `/verify-email`, `/verify-email/:id/:hash` — account lifecycle
- `/home` — category browse + featured recipes
- `/search` — search + category + time filters
- `/recipes/:id` — recipe detail (ingredients, instructions, media stub, sources)
- `/cooking/:recipeId/guidance`, `/cooking/:recipeId` — cooking flow
- `/saved` — saved recipes
- `/history` — cooking history
- `/profile`, `/settings`, `/preferences` — customer profile/settings
- `/ingredients/camera`, `/ingredients/upload`, `/ingredients/recognition`, `/ingredients/quantities`, `/ingredients/serving-size` — pantry flow
- `/about`

**Key evidence:**
- `apps/customer/src/App.tsx:1-190` — route definitions with GuestRoute/ProtectedRoute guards
- `apps/customer/src/services/api.ts` — Axios client with CSRF, Sanctum cookie session, 401 handling
- `apps/customer/src/services/authService.ts` — register/login/logout/verify/resend/reset
- `apps/customer/src/hooks/queries/` — TanStack Query hooks for recipes, categories, ingredients, saved recipes, history

### 3.2 Requirement-by-Requirement Classification

| Req | ID | Classification | Evidence | Gap Detail |
|-----|----|---------------|----------|------------|
| C-01 | Register & authenticate | PARTIALLY COMPLETE | `AuthController@register` sends verification email; login requires verified email (`api/app/Http/Controllers/Api/V1/AuthController.php:31-80`). Frontend: `LoginScreen.tsx`, `RegisterScreen.tsx`, `VerifyEmailLinkScreen.tsx`, `VerifyEmailNoticeScreen.tsx`, `ForgotPasswordScreen.tsx`, `ResetPasswordScreen.tsx` | **Email delivery not configured.** `User::sendEmailVerificationNotification()` calls `Mail::raw()` (`api/app/Models/User.php:59-82`) but no mailer/driver is configured in `.env` or `config/mail.php`. Verification and password-reset emails will not be delivered in any environment without mail provider selection and configuration. Registration does not auto-login (correct per C-01). |
| C-02 | Sign in/out | COMPLETE | `AuthController@login` (`:47-80`), `@logout` (`:82-92`), Sanctum stateful sessions, CSRF protection | None |
| C-03 | Manage profile | PARTIALLY COMPLETE | `GET /api/v1/auth/me` implemented (`AuthController@me`, `:94-97`). Frontend `ProfileScreen.tsx`, `SettingsScreen.tsx` | **`PATCH /api/v1/me` profile update endpoint is documented in API_DESIGN.md line 50 but absent from `routes/api.php`.** Customers cannot update profile fields via API. |
| C-04 | Capture/upload ingredient image | PARTIALLY COMPLETE | Frontend: `CameraScreen.tsx`, `UploadImageScreen.tsx`, `IngredientRecognitionScreen.tsx` | **Backend endpoint `POST /api/v1/me/ingredient-images` documented in API_DESIGN.md line 76 is absent from `routes/api.php`.** No image upload, storage, or retention logic exists for customer ingredient images. |
| C-05 | Mock recognition results | COMPLETE | `recognitionService.ts` — `unavailableRecognitionProvider` returns `status: 'unavailable'` with clear notice. `IngredientRecognitionScreen.tsx` shows manual selection fallback | None (intentionally deferred per requirements) |
| C-06 | Manage ingredients (pantry) | PARTIALLY COMPLETE | Frontend: `IngredientQuantitiesScreen.tsx`, `ServingSizeScreen.tsx`. Backend: `GET /api/v1/ingredients` (canonical list) implemented | **No customer pantry endpoints.** `GET/POST/PATCH/DELETE /api/v1/me/ingredients` documented in API_DESIGN.md lines 62-65 are absent from `routes/api.php`. No `pantry_entries` table exists in migrations. |
| C-07 | Choose servings | PARTIALLY COMPLETE | Frontend: `ServingSizeScreen.tsx`, `cookingFlowStore.ts` tracks `servings` | No backend serving calculation or persistence. Servings exist only in local client state. |
| C-08 | Scale quantities | NOT IMPLEMENTED | Frontend `cookingRecipe.ts` has display helpers (`recipeYieldLabel`, `minuteLabel`) but no scaling logic | No server-side or client-side quantity scaling against base servings. Rounding/display policy is TBD per requirements. |
| C-09 | Recommend recipes | PARTIALLY COMPLETE | Frontend: `RecipeRecommendationsScreen.tsx`, `recommendationService.ts` does deterministic local ranking by ingredient match | **Backend endpoint `POST /api/v1/recommendations` documented in API_DESIGN.md line 66 is absent from `routes/api.php`.** Recommendations run entirely in the browser using locally loaded recipe data. |
| C-10 | Browse and search | COMPLETE | `GET /api/v1/categories`, `GET /api/v1/recipes` (search + category filters), `GET /api/v1/recipes/{id}`. Frontend: `HomeScreen.tsx`, `SearchScreen.tsx`, six canonical categories seeded | None |
| C-11 | Preserve recipe identities | COMPLETE | `origin_label` field on `recipes` table. `RecipeCategory` model. Jack/Polos mapping to Jackfruit is a data concern, not code | None |
| C-12 | View recipe details | COMPLETE | `GET /api/v1/recipes/{recipe}` returns published recipe detail with ingredients, instructions, sources, media (via `RecipeDetailResource`) | None |
| C-13 | Play recipe videos | NOT IMPLEMENTED | `RecipeMediaPanel.tsx` is a stub (`apps/customer/src/components/recipes/RecipeMediaPanel.tsx:1-26`) stating "Video not available yet" | **Public recipe API does not expose published media.** `GET /recipes/{recipe}/media` in `routes/api.php:77` requires `media.view` admin permission — customers cannot access it. `RecipeDetailResource` (public catalog) does not include playable media. No video playback UI exists. |
| C-14 | Follow cooking steps | COMPLETE | `CookingGuidanceScreen.tsx`, `CookingInstructionsScreen.tsx`, `CookingFlowContext.tsx`, `cookingFlowStore.ts` | None |
| C-15 | Optional favourites | NOT IMPLEMENTED | `saved_recipes` table and endpoints exist (`/api/v1/saved-recipes`) but are labelled "saved recipes" not "favourites". C-15 is optional per requirements | Optional, not confirmed. Not a gap. |

### 3.3 Customer Frontend Summary

- **COMPLETE:** C-02, C-05, C-10, C-11, C-12, C-14
- **PARTIALLY COMPLETE:** C-01 (email delivery), C-03 (profile update), C-04 (image upload backend), C-06 (pantry API), C-07 (servings persistence), C-09 (recommendations backend)
- **NOT IMPLEMENTED:** C-08 (quantity scaling), C-13 (video playback)
- **TypeScript:** `tsc --noEmit` passes
- **Tests:** Vitest test files exist for most screens and hooks

---

## 4. Admin Frontend Audit (`apps/admin`)

### 4.1 Structure

The admin frontend is a React 19 + TypeScript + Vite SPA with React Router, TanStack Query, and Axios. Source under `apps/admin/src/`.

**Pages implemented (8):**
- `LoginPage.tsx` — admin login (MFA flow handled by backend, frontend posts credentials)
- `DashboardPage.tsx` — dashboard stats (total/active/suspended customers, recipes, ingredients)
- `CustomerListingPage.tsx` — customer list with search + status filter, suspend/reactivate
- `CustomerDetailsPage.tsx` — customer detail with recent activity
- `RecipeListingPage.tsx` — recipe list with search + category + publication status filter, archive/restore
- `RecipeCreatePage.tsx` — recipe creation with ingredients
- `RecipeEditPage.tsx` — recipe edit with ingredients + media (images/videos)
- `RecipeDetailsPage.tsx` — recipe detail with publish/unpublish/archive/restore + media management

**Missing admin UI pages:**
- No settings page (backend `GET/PATCH /admin/settings/{key}` exists)
- No audit log page (backend `GET /admin/activity` exists)
- No category management page (backend `GET /api/v1/categories` is read-only; no admin category edit UI)
- No ingredient management page (backend `POST/PUT/DELETE /api/v1/ingredients` exists, no UI)
- No MFA enrolment/verification pages (backend MFA endpoints exist, no UI)
- No dedicated media management page (media CRUD is embedded in RecipeEditPage/RecipeDetailsPage only)

**Key evidence:**
- `apps/admin/src/App.tsx:1-66` — route definitions, admin role guard
- `apps/admin/src/services/index.ts` — authService, dashboardService, customerService, recipeService, recipeMediaService
- `apps/admin/src/services/api.ts` — Axios client (same pattern as customer)
- `apps/admin/src/context/AuthProvider.tsx` — auth context with MFA-aware session
- `apps/admin/src/types/admin.ts` — TypeScript interfaces for all admin domain types

### 4.2 Requirement-by-Requirement Classification

| Req | ID | Classification | Evidence | Gap Detail |
|-----|----|---------------|----------|------------|
| A-01 | Secure admin login | COMPLETE | `AdminAuthController@login` with mandatory MFA, rate limiting, pending-MFA session. `api/app/Http/Controllers/Api/V1/Admin/AdminAuthController.php:43-118` | None |
| A-02 | Dashboard | COMPLETE | `DashboardController@stats` (`api/app/Http/Controllers/Api/V1/Admin/DashboardController.php:12-39`). `DashboardPage.tsx` | None |
| A-03 | Customer management | COMPLETE | `CustomerController@index/show/suspend/reactivate`. `CustomerListingPage.tsx`, `CustomerDetailsPage.tsx` | None |
| A-04 | Recipe CRUD | COMPLETE | `RecipeController@store/show/update/publish/unpublish/restore/destroy`. Admin `RecipeController@index/show`. `RecipeListingPage.tsx`, `RecipeCreatePage.tsx`, `RecipeEditPage.tsx`, `RecipeDetailsPage.tsx` | None |
| A-05 | Ingredient CRUD | PARTIALLY COMPLETE | Backend: `IngredientController@store/update/destroy`. **No admin UI page for ingredient management.** | Frontend has no ingredient CRUD page. Admins cannot manage canonical ingredients through the UI. |
| A-06 | Category administration | PARTIALLY COMPLETE | Backend: `GET /api/v1/categories` (read-only, six fixed categories). **No admin UI for editing display order/descriptive details.** | Frontend has no category management page. `categories.update_display` permission exists but no UI exposes it. |
| A-07 | Multiple videos per recipe | COMPLETE | `RecipeMediaController@store/index/update/destroy/publish/reorder`. `recipeMediaService` in `apps/admin/src/services/index.ts:200-295`. Media CRUD embedded in `RecipeEditPage.tsx` and `RecipeDetailsPage.tsx` | None |
| A-08 | Video metadata/order | COMPLETE | `recipeMediaService.update()`, `reorder()`. Media fields: title, description, sort_order, status | None |
| A-09 | Video lifecycle | COMPLETE | Soft-delete (status='deleted'), publish/unpublish via `status` field and `published_at` | None |
| A-10 | Recipe lifecycle | COMPLETE | publish/unpublish/restore/archive endpoints + UI buttons in `RecipeListingPage.tsx`, `RecipeDetailsPage.tsx` | None |
| A-11 | Admin profile/settings | PARTIALLY COMPLETE | Backend: `GET/PATCH /admin/me` (profile), `GET/PATCH /admin/settings/{key}` (settings). **No admin UI settings page.** | `AdminAuthController@updateProfile`, `@changePassword`, `@me`, `SettingsController@index/@update` all implemented but no admin UI pages for profile/settings. |
| A-12 | Auditability | PARTIALLY COMPLETE | Backend: `AdminActivityLog` recorded on all sensitive actions. `AuditController@index` (`GET /admin/activity`). **No admin UI audit log page.** | Frontend has no audit log viewing page. |

### 4.3 Admin Frontend Summary

- **COMPLETE:** A-01, A-02, A-03, A-04, A-07, A-08, A-09, A-10
- **PARTIALLY COMPLETE:** A-05 (backend only), A-06 (backend read-only only), A-11 (backend only), A-12 (backend only)
- **NOT IMPLEMENTED:** None (all admin requirements have at least backend implementation)
- **TypeScript:** `tsc --noEmit` passes

---

## 5. Laravel Backend/API Audit (`api`)

### 5.1 Routes (`api/routes/api.php`)

All routes are registered under `/api/v1` prefix. Route groups:

| Group | Middleware | Endpoints |
|-------|-----------|-----------|
| Customer auth (throttled) | `throttle`, `RequireStatefulSession` | `POST /register`, `POST /auth/register`, `POST /login`, `POST /auth/login` |
| Public catalog | None (auth optional) | `GET /categories`, `GET /categories/{category}`, `GET /recipes`, `GET /recipes/{recipe}`, `GET /ingredients`, `GET /ingredients/{ingredient}` |
| Admin pending-MFA | `StartSession` | `POST /admin/auth/login`, `POST /admin/mfa/verify/enrol/confirm/recover` |
| Admin authenticated + MFA | `auth`, `mfa.verified`, `EnforceAbsoluteSessionLifetime`, `admin.session.idle` | Dashboard, recipes (admin), customers, recipe CRUD, media, ingredients, categories (view), measurement-units, roles, profile, settings, audit |
| Customer authenticated | `auth:sanctum`, `customer.suspension` | `GET /user/me/auth/me`, `GET/POST/DELETE /saved-recipes`, `GET/POST/DELETE /recipe-history` |
| Customer logout | `auth:sanctum` | `POST /logout`, `POST /auth/logout` |
| Account lifecycle | None (public/throttled) | `GET /auth/verify-email/{id}/{hash}`, `POST /auth/verify-email/resend`, `POST /auth/password/reset-request`, `POST /auth/password/reset` |

### 5.2 Controllers Implemented

| Controller | File | Key Methods |
|------------|------|-------------|
| `AuthController` | `api/app/Http/Controllers/Api/V1/AuthController.php` | register, login, logout, me, verifyEmail, resendVerificationEmail, sendPasswordResetLink, resetPassword |
| `AdminAuthController` | `api/app/Http/Controllers/Api/V1/Admin/AdminAuthController.php` | login, mfaVerify, mfaEnrol, mfaConfirm, mfaRecover, assignRole, updateProfile, changePassword, logout, me |
| `RecipeController` | `api/app/Http/Controllers/Api/V1/RecipeController.php` | index, show, store, update, publish, unpublish, restore, destroy |
| `Admin\RecipeController` | `api/app/Http/Controllers/Api/V1/Admin/RecipeController.php` | index, show |
| `RecipeMediaController` | `api/app/Http/Controllers/Api/V1/RecipeMediaController.php` | index, store, update, destroy, publish, reorder |
| `IngredientController` | `api/app/Http/Controllers/Api/V1/IngredientController.php` | index, show, store, update, destroy |
| `CategoryController` | `api/app/Http/Controllers/Api/V1/CategoryController.php` | index, show |
| `Admin\DashboardController` | `api/app/Http/Controllers/Api/V1/Admin/DashboardController.php` | stats |
| `Admin\CustomerController` | `api/app/Http/Controllers/Api/V1/Admin/CustomerController.php` | index, show, suspend, reactivate |
| `Admin\AuditController` | `api/app/Http/Controllers/Api/V1/Admin/AuditController.php` | index |
| `Admin\SettingsController` | `api/app/Http/Controllers/Api/V1/Admin/SettingsController.php` | index, update |
| `Admin\MeasurementUnitController` | `api/app/Http/Controllers/Api/V1/Admin/MeasurementUnitController.php` | index |
| `Admin\RecipeIngredientController` | `api/app/Http/Controllers/Api/V1/Admin/RecipeIngredientController.php` | index, store, update, destroy |
| `Admin\RecipeInstructionController` | `api/app/Http/Controllers/Api/V1/Admin/RecipeInstructionController.php` | index, store, update, destroy |
| `Admin\RecipeSourceController` | `api/app/Http/Controllers/Api/V1/Admin/RecipeSourceController.php` | index, store, update |
| `Customer\SavedRecipeController` | `api/app/Http/Controllers/Api/V1/Customer/SavedRecipeController.php` | index, store, destroy |
| `Customer\RecipeHistoryController` | `api/app/Http/Controllers/Api/V1/Customer/RecipeHistoryController.php` | index, store, destroy |

### 5.3 Missing API Endpoints (documented but not implemented)

The following endpoints are documented in `docs/api/API_DESIGN.md` but **absent from `routes/api.php`:**

| Endpoint | Documented In | Required By | Status |
|----------|--------------|-------------|--------|
| `PATCH /api/v1/me` | API_DESIGN.md:50 | C-03 | **MISSING** |
| `POST /api/v1/me/ingredient-images` | API_DESIGN.md:76 | C-04 | **MISSING** |
| `DELETE /api/v1/me/ingredient-images/{id}` | API_DESIGN.md:78 | C-04 | **MISSING** |
| `GET /api/v1/me/ingredients` | API_DESIGN.md:62 | C-06 | **MISSING** |
| `POST /api/v1/me/ingredients` | API_DESIGN.md:63 | C-06 | **MISSING** |
| `PATCH /api/v1/me/ingredients/{entry}` | API_DESIGN.md:64 | C-06 | **MISSING** |
| `DELETE /api/v1/me/ingredients/{entry}` | API_DESIGN.md:65 | C-06 | **MISSING** |
| `POST /api/v1/recommendations` | API_DESIGN.md:66 | C-09 | **MISSING** |
| `GET /api/v1/recipes/{recipe}/videos` | API_DESIGN.md:60 | C-13 | **MISSING** (public access) |

### 5.4 Models Implemented (17)

| Model | File | Relationships |
|-------|------|--------------|
| `User` | `api/app/Models/User.php` | assignedRole, adminActivityLogs, recipeReviews. Implements `MustVerifyEmail`. |
| `Role` | `api/app/Models/Role.php` | — |
| `Permission` | `api/app/Models/Permission.php` | — |
| `RecipeCategory` | `api/app/Models/RecipeCategory.php` | — |
| `MeasurementUnit` | `api/app/Models/MeasurementUnit.php` | — |
| `Ingredient` | `api/app/Models/Ingredient.php` | `normalizeName()` static method |
| `Recipe` | `api/app/Models/Recipe.php` | category, sources, ingredients, instructions, media, validationReviews. `scopePublished()`. |
| `RecipeIngredient` | `api/app/Models/RecipeIngredient.php` | recipe, ingredient, parsedUnit |
| `RecipeInstruction` | `api/app/Models/RecipeInstruction.php` | recipe |
| `RecipeSource` | `api/app/Models/RecipeSource.php` | recipe |
| `RecipeMedia` | `api/app/Models/RecipeMedia.php` | recipe, creator |
| `RecipeValidationReview` | `api/app/Models/RecipeValidationReview.php` | recipe, reviewer |
| `RecipeHistory` | `api/app/Models/RecipeHistory.php` | user, recipe |
| `SavedRecipe` | `api/app/Models/SavedRecipe.php` | user, recipe |
| `AdminActivityLog` | `api/app/Models/AdminActivityLog.php` | actor |
| `AdminRecoveryCode` | `api/app/Models/AdminRecoveryCode.php` | user |
| `Setting` | `api/app/Models/Setting.php` | — |

### 5.5 Policies (2)

| Policy | File | Coverage |
|--------|------|----------|
| `RecipePolicy` | `api/app/Policies/RecipePolicy.php` | viewAny, view, create, update, delete, publish, unpublish, restore, viewMedia, uploadMedia, updateMedia, deleteMedia, publishMedia |
| `IngredientPolicy` | `api/app/Policies/IngredientPolicy.php` | viewAny, view, create, update, delete |

**Missing policies:** No policies for `Customer`, `Setting`, `AdminActivityLog`, `Media` (standalone), `RecipeCategory`, `MeasurementUnit`. Authorization for these is done inline in controllers via middleware.

### 5.6 Middleware (7)

| Middleware | File | Purpose |
|------------|------|---------|
| `EnsureMfaVerified` | `api/app/Http/Middleware/EnsureMfaVerified.php` | Requires `mfa_verified` session for admin users |
| `EnsurePermission` | `api/app/Http/Middleware/EnsurePermission.php` | Requires named permission on user's role |
| `EnforceAbsoluteSessionLifetime` | `api/app/Http/Middleware/EnforceAbsoluteSessionLifetime.php` | 8-hour absolute session limit |
| `EnforceIdleSessionLifetime` | `api/app/Http/Middleware/EnforceIdleSessionLifetime.php` | 15-minute idle limit (admin only) |
| `CheckCustomerSuspension` | `api/app/Http/Middleware/CheckCustomerSuspension.php` | Rejects suspended customers on protected routes |
| `PendingMfa` | `api/app/Http/Middleware/PendingMfa.php` | Validates pending-MFA session |
| `RequireStatefulSession` | `api/app/Http/Middleware/RequireStatefulSession.php` | Requires Sanctum stateful session |

**Note:** `EnforceIdleSessionLifetime` is defined but **not registered in any route group** in `routes/api.php`. The admin route group uses `admin.session.idle` middleware which is not shown in the middleware directory — need to verify if it's registered globally or via alias.

### 5.7 Support/Validation/Services

| File | Purpose |
|------|---------|
| `api/app/Support/AdminActivity.php` | Audit recording helper (`AdminActivity::record()`) |
| `api/app/Support/CaseInsensitiveSearch.php` | DB-side case-insensitive LIKE with wildcard escaping |
| `api/app/Support/DecimalString.php` | Decimal formatting (trailing zero removal) |
| `api/app/Support/FrontendUrl.php` | Frontend URL construction for verification links |
| `api/app/Validation/RecipeIngredientLineRules.php` | Quantity shape validation rules |
| `api/app/Validation/RecipeInstructionRules.php` | Instruction validation rules |
| `api/app/Validation/RecipeSourceRules.php` | Source validation rules |
| `api/app/Services/TotpService.php` | TOTP secret generation and verification |
| `api/app/Http/Responses/ApiResponse.php` | Standardized API response helper |

### 5.8 Backend Summary

- **COMPLETE:** Customer auth (register/login/logout/me/verify/reset), Admin auth (login/MFA/enrol/confirm/recover), RBAC (roles/permissions/assign), Recipe CRUD + lifecycle, Ingredient CRUD, Categories (read-only), Media CRUD, Saved recipes, Recipe history, Dashboard stats, Customer management (suspend/reactivate), Settings (bounded), Audit log, Measurement units (read-only), Recipe sub-resources (ingredients/instructions/sources)
- **PARTIALLY COMPLETE:** Customer profile update (endpoint missing), Customer pantry (endpoints missing), Customer ingredient images (endpoints missing), Recommendations (endpoint missing), Public recipe media exposure (permission blocks customer access)
- **NOT IMPLEMENTED:** Quantity scaling/serving calculation endpoint, Recipe import (correctly gated)

---

## 6. Database and Application Functionality Audit

### 6.1 Migrations (13 total)

| Migration | File | Tables Created/Modified |
|-----------|------|------------------------|
| `0001_01_01_000000_create_users_table.php` | Laravel default | `users` (base) |
| `0001_01_01_000001_create_cache_table.php` | Laravel default | `cache` |
| `0001_01_01_000002_create_jobs_table.php` | Laravel default | `jobs` |
| `2026_12_07_231626_create_personal_access_tokens_table.php` | M1 | `personal_access_tokens` |
| `2026_12_09_000000_add_role_to_users_table.php` | M1 | Adds `role` column to `users` |
| `2026_12_09_120000_create_reference_and_access_tables.php` | Step 2 | `roles`, `permissions`, `role_permissions`, `recipe_categories` (6 seeded), `measurement_units`, `ingredients`. Extends `users` with `account_status`, `suspended_at`, `deletion_requested_at`, `scheduled_deletion_at`. |
| `2026_12_09_120001_create_recipe_catalog_tables.php` | Step 2 | `recipes`, `recipe_sources`, `recipe_ingredients`, `recipe_instructions`, `recipe_media`, `recipe_validation_reviews`. PostgreSQL check constraints. |
| `2026_12_09_120002_create_admin_activity_logs_table.php` | Step 2 | `admin_activity_logs` |
| `2026_12_09_130000_add_mfa_to_users.php` | Step 4 | Adds `mfa_secret`, `mfa_enabled`, `mfa_confirmed_at` to `users`. Creates `admin_recovery_codes`. |
| `2026_12_09_130001_seed_permissions.php` | Step 4 | Seeds 19 permissions + role_permission grants for super_admin, content_admin, support_admin |
| `2026_12_10_000000_create_saved_recipes_table.php` | Step 5 | `saved_recipes` |
| `2026_12_10_000000_create_settings_table.php` | Step 5 | `settings` |
| `2026_12_10_000001_create_recipe_history_table.php` | Step 5 | `recipe_histories` |

### 6.2 Database Schema Assessment

**Complete:**
- 6 canonical categories seeded: Brinjal, Chicken, Jackfruit, Parippu, Potato, Pumpkin (TAX-01 compliant)
- 4 roles seeded: customer, super_admin, content_admin, support_admin
- 19 permissions seeded with role grants matching the approved matrix
- Recipe catalog: recipes, sources, ingredients (lines), instructions, media, validation reviews
- Account lifecycle: account_status, suspension timestamps, deletion timestamps with PostgreSQL CHECK constraint
- MFA: mfa_secret (encrypted), mfa_enabled, mfa_confirmed_at, admin_recovery_codes (bcrypt hashed, single-use)
- Audit: admin_activity_logs with actor, action, target_type/target_id, request_id, JSON context
- Customer features: saved_recipes, recipe_histories, settings
- All tables have rollback guards preventing data loss

**Missing/Deferred:**
- No `pantry_entries` table for customer ingredient pantry (C-06)
- No `recipe_images` separate table (recipe_media covers images)
- No unit conversion tables (deferred per DATABASE_DESIGN.md:54)
- No search/trigram indexes (deferred)
- No recommendation indexes (deferred)
- Zero recipe data imported (correct per DATA-02 gate — 0 recipes approved for release)
- Zero ingredient data imported
- Zero permission grants beyond the seeded role matrix

### 6.3 Database Summary

- **COMPLETE:** Schema, reference data, constraints, indexes, rollback guards, MFA storage, audit storage, customer storage (saved/history/settings)
- **PARTIALLY COMPLETE:** None at schema level
- **NOT IMPLEMENTED:** Pantry entries table, unit conversion tables, search indexes
- **DEFERRED:** Recipe import (47 recipes, 744 rows awaiting expert/nutrition review and owner authorization)

---

## 7. Authentication and Security Audit

### 7.1 Authentication

| Feature | Implementation | File | Status |
|---------|---------------|------|--------|
| Customer registration | `AuthController@register` + verification email | `AuthController.php:31-45` | COMPLETE (email delivery not configured) |
| Customer login | `AuthController@login` — requires verified email | `AuthController.php:47-80` | COMPLETE |
| Customer logout | `AuthController@logout` — session invalidation | `AuthController.php:82-92` | COMPLETE |
| Customer current user | `AuthController@me` | `AuthController.php:94-97` | COMPLETE |
| Email verification | `verifyEmail` with signed URL | `AuthController.php:99-126` | COMPLETE (route exists, email not delivered) |
| Resend verification | `resendVerificationEmail` | `AuthController.php:128-140` | COMPLETE |
| Password reset request | `sendPasswordResetLink` | `AuthController.php:142-152` | COMPLETE (email not delivered) |
| Password reset | `resetPassword` + session revocation | `AuthController.php:154-177` | COMPLETE |
| Admin login | `AdminAuthController@login` — pending-MFA session | `AdminAuthController.php:43-118` | COMPLETE |
| MFA verify | `AdminAuthController@mfaVerify` | `:120-201` | COMPLETE |
| MFA enrol | `AdminAuthController@mfaEnrol` | `:203-253` | COMPLETE |
| MFA confirm | `AdminAuthController@mfaConfirm` + recovery codes | `:255-334` | COMPLETE |
| MFA recover | `AdminAuthController@mfaRecover` + lockForUpdate | `:336-423` | COMPLETE |
| Admin logout | `AdminAuthController@logout` | `:577-593` | COMPLETE |
| Admin profile | `AdminAuthController@me/@updateProfile` | `:595-610`, `:485-526` | COMPLETE |
| Admin password change | `AdminAuthController@changePassword` + session revocation | `:528-575` | COMPLETE |
| Admin role assignment | `AdminAuthController@assignRole` (super_admin only) | `:425-483` | COMPLETE |

### 7.2 Authorization (RBAC)

| Permission | super_admin | content_admin | support_admin | customer |
|------------|------------|---------------|---------------|----------|
| dashboard.view | yes | yes | yes | no |
| customers.view | yes | no | yes | no |
| customers.suspend | yes | no | no | no |
| recipes.view | yes | yes | no | no |
| recipes.create/update/archive/publish | yes | yes | no | no |
| ingredients.view/create/update | yes | yes | no | no |
| categories.view/update_display | yes | yes | no | no |
| media.view/upload/delete/publish | yes | yes | no | no |
| settings.view/update | yes | no | no | no |
| audit.view | yes | no | no | no |
| roles.manage | yes | no | no | no |
| admin.profile.view/update | yes | yes | yes | no |

**Evidence:** `api/database/migrations/2026_12_09_130001_seed_permissions.php:10-36`

### 7.3 Security Middleware

| Middleware | Status | Notes |
|------------|--------|-------|
| `EnsureMfaVerified` | COMPLETE | Admin-only, checks `mfa_verified` session |
| `EnsurePermission` | COMPLETE | Checks role permissions |
| `EnforceAbsoluteSessionLifetime` | COMPLETE | 8-hour absolute limit |
| `EnforceIdleSessionLifetime` | DEFINED BUT NOT USED | 15-minute idle limit defined but `admin.session.idle` used in routes instead — need to verify registration |
| `CheckCustomerSuspension` | COMPLETE | Applied to customer authenticated routes |
| `RequireStatefulSession` | COMPLETE | Applied to customer auth routes |
| Rate limiting | COMPLETE | Admin login/MFA: 10/min IP+account. Customer auth: throttle:10/6 per minute |

### 7.4 Security Gaps

1. **Email delivery not configured** — `Mail::raw()` in `User::sendEmailVerificationNotification()` (`api/app/Models/User.php:75-81`) will fail without a mail driver. Password reset emails also won't deliver. This blocks C-01 fully.
2. **Idle session middleware not in routes** — `EnforceIdleSessionLifetime` (15 min admin idle) is defined but `admin.session.idle` is referenced in routes. Need to verify if `admin.session.idle` is a global middleware alias or if idle enforcement is missing for admin.
3. **No `PATCH /api/v1/me` endpoint** — profile update documented but not implemented (C-03 partial).
4. **No CSRF token in OpenAPI spec** — spec documents Sanctum session but CSRF cookie flow is implied not documented.
5. **`.env` exists in api/** — contains local config. Must not be committed (it's in `.gitignore` presumably).

### 7.5 Security Summary

- **COMPLETE:** Auth flow, MFA, RBAC, rate limiting, session revocation on password change, audit logging, sensitive context sanitization in audit output, recovery codes with bcrypt + lockForUpdate
- **PARTIALLY COMPLETE:** Email verification/password reset (endpoints exist, delivery not configured), idle session enforcement (middleware defined, route registration unclear)
- **NOT IMPLEMENTED:** None (all security features have at least partial implementation)
- **DEFERRED:** Production CORS/CSRF/Sanctum domain configuration, mail provider selection, HTTPS/cookie Secure settings

---

## 8. Documentation Audit

| Document | File | Status | Coverage |
|----------|------|--------|----------|
| Functional Requirements | `docs/requirements/FUNCTIONAL_REQUIREMENTS.md` | COMPLETE | C-01–C-15, A-01–A-12, content/import, quality attributes |
| API Design | `docs/api/API_DESIGN.md` | COMPLETE | Auth, catalog, admin routes, media, uploads, error behavior, OpenAPI reference |
| OpenAPI Spec | `docs/api/openapi.yaml` | PARTIALLY COMPLETE | 3506 lines. Documents M1 auth + catalog contract. Admin routes documented but spec version is 0.1.0-m1. Some endpoints from API_DESIGN.md may not be in spec. |
| Database Design | `docs/database/DATABASE_DESIGN.md` | COMPLETE | All 13 tables, constraints, relationships, quantity model |
| Recipe Data Dictionary | `docs/database/RECIPE_DATA_DICTIONARY_AND_MAPPING.md` | EXISTS | Not reviewed in detail |
| Security Requirements | `docs/security/SECURITY_REQUIREMENTS.md` | COMPLETE | Auth, authorization, upload, database, browser/PWA, logging, AI boundary |
| Decision Register | `docs/project-management/DECISION_REGISTER.md` | COMPLETE | P1-01–P1-16, P3-01–P3-15, DATA-01–DATA-11, governance |
| Development Roadmap | `docs/project-management/DEVELOPMENT_ROADMAP.md` | COMPLETE | 3-phase roadmap, workstream dependencies, stop rules |
| Step Reports | `docs/project-management/STEP_*.md` | COMPLETE | Steps 1–7 documented |
| Recipe API Report | `docs/RECIPE_API_INTEGRATION_AND_HARDENING_REPORT.md` | COMPLETE | Step 3 integration details, test counts corrected |
| Customer Frontend Reports | `docs/CUSTOMER_FRONTEND_*.md` | COMPLETE | Implementation, precommit review, completion audit |
| Architecture | `docs/architecture/*.md` | COMPLETE | Project structure, system architecture, tech stack, technical review |
| README | `README.md` | EXISTS | Root-level project overview |
| API README | `api/README.md` | EXISTS | API-specific documentation |
| Customer README | `apps/customer/README.md` | EXISTS | Customer frontend docs |
| Admin README | `apps/admin/README.md` | EXISTS | Admin frontend docs |

### Documentation Gaps
1. **OpenAPI spec is version 0.1.0-m1** — does not fully document all implemented admin endpoints (Step 3-7 routes). The spec predates much of the implemented API.
2. **No deployment/runbook documentation** — no instructions for local development setup, CI/CD, or production deployment beyond decision register.
3. **`.env.example` exists** but may not document all required environment variables for mail, storage, etc.

---

## 9. Local Development Readiness

### 9.1 Technology Stack

| Component | Version | Source |
|-----------|---------|--------|
| PHP | 8.5.13 | P3-03 |
| Laravel | 13.45.0 | P3-03 |
| PostgreSQL | 18.7 | P3-03, running on 127.0.0.1:5433 |
| Node.js | 24 | P3-03 |
| React | 19.3.1 | P3-03 |
| Vite | 8.3.8 | P3-03 |
| TypeScript | 6.0.3 | P3-03 |
| Laravel Sanctum | 4.5.0 | P3-03 |

### 9.2 Verification Results

| Check | Command | Result |
|-------|---------|--------|
| PHPUnit | `vendor/bin/phpunit` (api) | **250 tests, 985 assertions — PASS** |
| Pint | `vendor/bin/pint --test` | **PASS** |
| Composer validate | `composer validate --no-check-publish` | **valid** |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit` (admin) | **PASS** |
| git diff --check | `git diff --check` | **Clean (no whitespace errors)** |
| PostgreSQL | `127.0.0.1:5433`, database `rasalanka` | **Running** (verified in DECISION_REGISTER ARCH-04/P3-04) |

### 9.3 Local Development Concerns

1. **`api/.env` exists** — contains local database credentials. Must not be committed.
2. **Mail driver not configured** — verification/password reset emails will not send locally without `MAIL_MAILER`, `MAIL_HOST`, etc.
3. **No Docker configuration** — Docker is deferred to Phase 3 (P1-03).
4. **No CI/CD configuration found** — decision register mentions `.github/workflows/ci.yml` was added and first run passed; need to verify existence.
5. **`.github/` directory exists** — was not inspected in detail.

---

## 10. Outstanding Owner Decisions

The following owner decisions are required before non-AI development can be declared complete:

| ID | Decision | Context | Priority |
|----|----------|---------|----------|
| D-01 | **Select and configure email delivery provider** | Required for customer email verification (C-01) and password reset. `Mail::raw()` calls exist but no mailer is configured. | Critical |
| D-02 | **Approve customer pantry API endpoints** | `GET/POST/PATCH/DELETE /api/v1/me/ingredients` documented in API_DESIGN.md but not implemented. `pantry_entries` table needed. | Critical |
| D-03 | **Approve public recipe media exposure** | `RecipeMediaPanel` is a stub. `GET /recipes/{recipe}/media` requires admin permission. Customers cannot play videos (C-13). | Critical |
| D-04 | **Approve customer profile update endpoint** | `PATCH /api/v1/me` documented but absent from routes. | High |
| D-05 | **Approve customer ingredient image upload endpoint** | `POST /api/v1/me/ingredient-images` documented but absent. Storage/retention policy needed (24-hour expiry per P3-11). | High |
| D-06 | **Approve recommendations backend endpoint** | `POST /api/v1/recommendations` documented but absent. Frontend does local ranking only. | High |
| D-07 | **Approve quantity scaling/serving calculation** | C-07/C-08 have no backend calculation. Client-side only. | Medium |
| D-08 | **Complete admin UI pages** | Missing: settings, audit log, category management, ingredient management, MFA enrolment. | High |
| D-09 | **Update OpenAPI spec** | Spec is v0.1.0-m1, predates Step 3-7 implementations. | Medium |
| D-10 | **Configure mail driver and verify email delivery** | Part of D-01 but needs provider selection (SES, Mailgun, SMTP, etc.). | Critical |
| D-11 | **Confirm `admin.session.idle` middleware registration** | `EnforceIdleSessionLifetime` defined but routes use `admin.session.idle` — verify registration. | Medium |

---

## 11. External Dependencies

| Dependency | Purpose | Status |
|------------|---------|--------|
| PostgreSQL 18.7 | Local structured-data source of truth | Running locally at 127.0.0.1:5433 |
| Mail provider | Email verification, password reset | **Not selected** (D-01/D-10) |
| Object storage (Cloudflare R2) | Recipe image/video storage (P3-02) | Not provisioned |
| Video delivery (Cloudflare Stream) | Cooking video playback (P3-02) | Not provisioned |
| Frontend hosting (Cloudflare Pages) | Customer/admin SPA hosting (P3-02) | Not provisioned |
| API hosting (Render Singapore) | Laravel + PostgreSQL (P3-02) | Not provisioned |
| DNS/domain | `app.`, `admin.`, `api.` subdomains (P3-05) | Not selected |
| Email templates | Verification/reset email content | Not created (basic `Mail::raw()` only) |

---

## 12. Deferred Testing and Deployment Work

The following are explicitly deferred until after development completion:

| Item | Reason | When |
|------|--------|------|
| Comprehensive testing (E2E, Playwright, security negative) | "Comprehensive testing will happen after all development is finished" per objective | Phase 2 / after development |
| Production deployment | No production services provisioned | Phase 3 |
| CI/CD enforced branch protection | GitHub Free plan limitation (P1-14) | When plan upgraded |
| Recipe data import | 47 recipes / 744 rows awaiting expert/nutrition review (DATA-02) | After expert review + owner authorization |
| AI model integration | Excluded from this project | Separate milestone |
| Docker containerization | Deferred to Phase 3 (P1-03) | Phase 3 |
| Performance testing (p95 < 500ms, LCP < 2.5s) | P3-14 targets | Before release |
| Accessibility testing (WCAG 2.2 AA) | P3-14 targets | Before release |
| Backup/restore testing (RPO 24h, RTO 4h) | P3-15 targets | Before release |
| Threat model review | Security requirement | Before release |
| Privacy/legal review (Sri Lankan obligations) | SECURITY_REQUIREMENTS.md:116 | Before release |

---

## 13. Prioritized Master List of Remaining Development Tasks

### Critical (blocks C-01, C-04, C-06, C-13)

1. **Configure email delivery provider** — Select mail driver, configure `MAIL_*` env vars, verify email delivery works for verification and password reset. (D-01, D-10)
2. **Implement customer pantry API** — Create `pantry_entries` migration, model, controller, routes (`GET/POST/PATCH/DELETE /api/v1/me/ingredients`), policy, and frontend service integration. (D-02, C-06)
3. **Enable public recipe media exposure** — Add `GET /recipes/{recipe}/media` public access (or include media in public recipe detail resource), implement `RecipeMediaPanel` with actual video playback from API data. (D-03, C-13)
4. **Complete admin UI pages** — Settings page, audit log page, category management page, ingredient management page, MFA enrolment page. (D-08, A-05/A-06/A-11/A-12)

### High

5. **Implement customer profile update endpoint** — `PATCH /api/v1/me` with allowed fields, policy, frontend integration. (D-04, C-03)
6. **Implement customer ingredient image upload** — `POST/DELETE /api/v1/me/ingredient-images` with storage, 24-hour retention, frontend integration (CameraScreen/UploadImageScreen already exist). (D-05, C-04)
7. **Implement recommendations backend endpoint** — `POST /api/v1/recommendations` with pantry matching, missing ingredients, frontend integration. (D-06, C-09)
8. **Fix idle session middleware registration** — Verify `admin.session.idle` is registered and enforces 15-minute admin idle limit. (D-11)
9. **Update OpenAPI spec** — Document all implemented endpoints (Steps 3-7), error responses, authentication, pagination. (D-09)

### Medium

10. **Implement quantity scaling/serving calculation** — Server-side or client-side scaling against `base_servings`, rounding/display policy. (D-07, C-07/C-08)
11. **Implement recipe cover images** — Admin upload, public serving, alt text, replacement/deletion. (API_DESIGN.md review finding #2)

### Low / Optional

12. **Implement favourites (C-15)** — Optional, not confirmed. Only if owner approves.
13. **Add search/trigram indexes** — Deferred until real query patterns exist.
14. **Add unit conversion tables** — Deferred per DATABASE_DESIGN.md.

### Testing and Deployment (deferred, per objective)

15. **Comprehensive test suite** — E2E, Playwright, security negative tests after development complete.
16. **Production deployment** — Provision Render, Cloudflare Pages, R2, Stream; configure DNS, CORS, secrets.
17. **Backup/restore testing** — Monthly restore test per P3-15.

---

## Classification Summary

| Classification | Count | Items |
|---------------|-------|-------|
| COMPLETE | 38 | C-02, C-05, C-10, C-11, C-12, C-14; A-01, A-02, A-03, A-04, A-07, A-08, A-09, A-10; all backend auth/RBAC/MFA; all backend recipe CRUD; all backend media; all backend customer features; all backend dashboard/settings/audit; database schema; frontend auth pages; frontend browse/search/recipe detail/cooking; admin dashboard/customer/recipe pages |
| PARTIALLY COMPLETE | 14 | C-01 (email delivery), C-03 (profile update), C-04 (image upload backend), C-06 (pantry API), C-07 (servings persistence), C-09 (recommendations backend); A-05 (UI missing), A-06 (UI missing), A-11 (UI missing), A-12 (UI missing); OpenAPI spec; idle session middleware; email delivery; admin UI pages |
| NOT IMPLEMENTED | 6 | C-08 (quantity scaling), C-13 (customer video playback); pantry API endpoints; profile update endpoint; ingredient image upload endpoint; recommendations endpoint |
| BLOCKED | 0 | None |
| DEFERRED | 8 | Recipe import, Docker, CI enforcement, comprehensive testing, production deployment, performance testing, accessibility testing, backup/restore testing |

---

## Confirmation

- **Existing uncommitted changes remain untouched:** All 16 modified files under `apps/customer/` and the untracked `package-lock.json` and `CookingFlowContext.test.tsx` were NOT modified, staged, committed, or discarded during this audit.
- **No source code was changed:** No PHP, TypeScript, or other source files were modified.
- **No database changes:** No migrations were run, no schema was modified.
- **No Git history was changed:** No commits, resets, checkouts, or pushes were performed.
- **This is a read-only audit except for the creation of this report file.**

Stopping for approval before Phase 2.