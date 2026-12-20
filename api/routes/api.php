<?php

use App\Http\Controllers\Api\V1\Admin\AdminAuthController;
use App\Http\Controllers\Api\V1\Admin\AuditController;
use App\Http\Controllers\Api\V1\Admin\CatalogImageController;
use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\CustomerController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\MeasurementUnitController as AdminMeasurementUnitController;
use App\Http\Controllers\Api\V1\Admin\NutritionController as AdminNutritionController;
use App\Http\Controllers\Api\V1\Admin\RecipeController as AdminRecipeController;
use App\Http\Controllers\Api\V1\Admin\RecipeIngredientController as AdminRecipeIngredientController;
use App\Http\Controllers\Api\V1\Admin\RecipeInstructionController as AdminRecipeInstructionController;
use App\Http\Controllers\Api\V1\Admin\RecipeSourceController as AdminRecipeSourceController;
use App\Http\Controllers\Api\V1\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Api\V1\Admin\RoleController as AdminRoleController;
use App\Http\Controllers\Api\V1\Admin\SettingsController;
use App\Http\Controllers\Api\V1\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\MobileAuthController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\Customer\IngredientImageController;
use App\Http\Controllers\Api\V1\Customer\PantryController;
use App\Http\Controllers\Api\V1\Customer\RecipeHistoryController as CustomerRecipeHistoryController;
use App\Http\Controllers\Api\V1\Customer\RecommendationController;
use App\Http\Controllers\Api\V1\Customer\SavedRecipeController as CustomerSavedRecipeController;
use App\Http\Controllers\Api\V1\IngredientController;
use App\Http\Controllers\Api\V1\IngredientRecognitionController;
use App\Http\Controllers\Api\V1\MediaFileController;
use App\Http\Controllers\Api\V1\RecipeController;
use App\Http\Controllers\Api\V1\RecipeMediaController;
use App\Http\Middleware\EnforceAbsoluteSessionLifetime;
use App\Http\Middleware\RequireStatefulSession;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

Route::prefix('v1')->group(function () {
    Route::middleware(['throttle:10,1', RequireStatefulSession::class])->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/auth/register', [AuthController::class, 'register']);
    });

    Route::middleware(['throttle:6,1', RequireStatefulSession::class])->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/auth/login', [AuthController::class, 'login']);
    });

    // Mobile (Flutter) token authentication: no stateful browser session required.
    Route::middleware(['throttle:6,1'])->group(function () {
        Route::post('/auth/mobile/login', [MobileAuthController::class, 'login']);
    });
    Route::post('/auth/mobile/register', [MobileAuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/auth/mobile/logout', [MobileAuthController::class, 'logout'])->middleware('auth:sanctum');

    // Mobile (Flutter) password recovery (reuse AuthController logic).
    Route::post('/auth/mobile/password/reset-request', [AuthController::class, 'sendPasswordResetLink'])
        ->middleware('throttle:password.reset.request');
    Route::post('/auth/mobile/password/reset', [AuthController::class, 'resetPassword'])
        ->middleware('throttle:password.reset');

    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/categories/{category}', [CategoryController::class, 'show']);

    Route::get('/recipes', [RecipeController::class, 'index']);
    Route::get('/recipes/{recipe}', [RecipeController::class, 'show']);
    // Public recipe media comes with the recipe detail (RecipeController::show).
    // There is no separate public media list: GET /recipes/{recipe}/media is
    // the admin list below, which needs the media.view permission.

    Route::get('/ingredients', [IngredientController::class, 'index']);
    Route::get('/ingredients/{ingredient}', [IngredientController::class, 'show']);

    // Uploaded photos (recipes, ingredients, categories), served without a storage symlink.
    // Stateless on purpose: these responses are publicly cacheable (browsers,
    // Vercel's CDN), so they must never start a session or set the session or
    // XSRF-TOKEN cookies that Sanctum adds for requests from the frontends.
    Route::get('/media/{path}', [MediaFileController::class, 'show'])
        ->where('path', '.*')
        ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class);

    // Photo -> ingredient suggestions. Public like the rest of the catalogue;
    // throttled because each call runs the recognition model.
    Route::post('/ingredient-recognition', [IngredientRecognitionController::class, 'store'])
        ->middleware('throttle:ingredient.recognition');

    // Pending-MFA authentication flow: session-based, NOT auth.
    Route::middleware([StartSession::class])->group(function () {
        Route::post('/admin/auth/login', [AdminAuthController::class, 'login']);
        Route::post('/admin/mfa/verify', [AdminAuthController::class, 'mfaVerify']);
        Route::post('/admin/mfa/enrol', [AdminAuthController::class, 'mfaEnrol']);
        Route::post('/admin/mfa/confirm', [AdminAuthController::class, 'mfaConfirm']);
        Route::post('/admin/mfa/recover', [AdminAuthController::class, 'mfaRecover']);
    });

    // Fully authenticated + MFA-verified session required.
    Route::middleware([StartSession::class, 'auth', 'mfa.verified', EnforceAbsoluteSessionLifetime::class, 'admin.session.idle'])->group(function () {
        Route::get('/admin/dashboard/stats', [DashboardController::class, 'stats'])->middleware('permission:dashboard.view');
        Route::get('/admin/reports', [AdminReportController::class, 'index'])->middleware('permission:dashboard.view');

        Route::get('/admin/recipes', [AdminRecipeController::class, 'index'])->middleware('permission:recipes.view');
        Route::get('/admin/recipes/{recipe}', [AdminRecipeController::class, 'show'])->middleware('permission:recipes.view');

        Route::post('/admin/auth/logout', [AdminAuthController::class, 'logout'])->middleware('permission:admin.profile.view');
        Route::get('/admin/me', [AdminAuthController::class, 'me'])->middleware('permission:admin.profile.view');

        Route::get('/admin/customers', [CustomerController::class, 'index'])->middleware('permission:customers.view');
        Route::get('/admin/customers/{customer}', [CustomerController::class, 'show'])->middleware('permission:customers.view');
        Route::post('/admin/customers/{customer}/suspend', [CustomerController::class, 'suspend'])->middleware('permission:customers.suspend');
        Route::post('/admin/customers/{customer}/reactivate', [CustomerController::class, 'reactivate'])->middleware('permission:customers.suspend');

        // Every account (customers and admins).
        Route::get('/admin/users', [AdminUserController::class, 'index'])->middleware('permission:users.view');
        Route::get('/admin/users/{user}', [AdminUserController::class, 'show'])->middleware('permission:users.view');
        Route::post('/admin/users', [AdminUserController::class, 'store'])->middleware('permission:users.manage');
        Route::patch('/admin/users/{user}', [AdminUserController::class, 'update'])->middleware('permission:users.manage');
        Route::delete('/admin/users/{user}', [AdminUserController::class, 'destroy'])->middleware('permission:users.manage');

        // Photos for ingredients and categories.
        Route::post('/admin/ingredients/{ingredient}/image', [CatalogImageController::class, 'storeIngredient'])->middleware('permission:ingredients.update');
        Route::delete('/admin/ingredients/{ingredient}/image', [CatalogImageController::class, 'destroyIngredient'])->middleware('permission:ingredients.update');
        Route::post('/admin/categories/{category}/image', [CatalogImageController::class, 'storeCategory'])->middleware('permission:categories.update_display');
        Route::delete('/admin/categories/{category}/image', [CatalogImageController::class, 'destroyCategory'])->middleware('permission:categories.update_display');

        // Descriptions and nutrition of ingredients (per 100 g) and recipes (per serving).
        Route::get('/admin/nutrition/ingredients', [AdminNutritionController::class, 'ingredients'])->middleware('permission:ingredients.view');
        Route::put('/admin/nutrition/ingredients/{ingredient}', [AdminNutritionController::class, 'saveIngredient'])->middleware('permission:ingredients.update');
        Route::delete('/admin/nutrition/ingredients/{ingredient}', [AdminNutritionController::class, 'destroyIngredient'])->middleware('permission:ingredients.update');
        Route::get('/admin/nutrition/recipes', [AdminNutritionController::class, 'recipes'])->middleware('permission:recipes.view');
        Route::put('/admin/nutrition/recipes/{recipe}', [AdminNutritionController::class, 'saveRecipe'])->middleware('permission:recipes.update');
        Route::delete('/admin/nutrition/recipes/{recipe}', [AdminNutritionController::class, 'destroyRecipe'])->middleware('permission:recipes.update');

        // Recipe categories.
        Route::get('/admin/categories', [AdminCategoryController::class, 'index'])->middleware('permission:categories.view');
        Route::post('/admin/categories', [AdminCategoryController::class, 'store'])->middleware('permission:categories.create');
        Route::patch('/admin/categories/{category}', [AdminCategoryController::class, 'update'])->middleware('permission:categories.update_display');
        Route::delete('/admin/categories/{category}', [AdminCategoryController::class, 'destroy'])->middleware('permission:categories.delete');

        // Roles and permissions.
        Route::get('/admin/roles', [AdminRoleController::class, 'index'])->middleware('permission:roles.view');
        Route::post('/admin/roles', [AdminRoleController::class, 'store'])->middleware('permission:roles.manage');
        Route::patch('/admin/roles/{role:key}', [AdminRoleController::class, 'update'])->middleware('permission:roles.manage');
        Route::delete('/admin/roles/{role:key}', [AdminRoleController::class, 'destroy'])->middleware('permission:roles.manage');

        Route::post('/recipes', [RecipeController::class, 'store'])->middleware('permission:recipes.create', 'throttle:recipe.create');
        Route::put('/recipes/{recipe}', [RecipeController::class, 'update'])->middleware('permission:recipes.update', 'throttle:recipe.update');
        Route::patch('/recipes/{recipe}', [RecipeController::class, 'update'])->middleware('permission:recipes.update', 'throttle:recipe.update');
        Route::post('/recipes/{recipe}/publish', [RecipeController::class, 'publish'])->middleware('permission:recipes.publish', 'throttle:recipe.publish');
        Route::post('/recipes/{recipe}/unpublish', [RecipeController::class, 'unpublish'])->middleware('permission:recipes.publish', 'throttle:recipe.publish');
        Route::post('/recipes/{recipe}/restore', [RecipeController::class, 'restore'])->middleware('permission:recipes.archive', 'throttle:recipe.archive');
        Route::delete('/recipes/{recipe}', [RecipeController::class, 'destroy'])->middleware('permission:recipes.archive', 'throttle:recipe.archive');

        Route::get('/recipes/{recipe}/media', [RecipeMediaController::class, 'index'])->middleware('permission:media.view');
        // Admin preview of any recipe photo, including unpublished ones (RecipeMedia::fileUrl).
        Route::get('/admin/recipes/{recipe}/media/{media}/file', [RecipeMediaController::class, 'file'])->middleware('permission:media.view');
        Route::post('/recipes/{recipe}/media', [RecipeMediaController::class, 'store'])->middleware('permission:media.upload', 'throttle:media.upload');
        Route::put('/recipes/{recipe}/media/{media}', [RecipeMediaController::class, 'update'])->middleware('permission:media.upload', 'throttle:media.upload');
        Route::patch('/recipes/{recipe}/media/{media}', [RecipeMediaController::class, 'update'])->middleware('permission:media.upload', 'throttle:media.upload');
        Route::delete('/recipes/{recipe}/media/{media}', [RecipeMediaController::class, 'destroy'])->middleware('permission:media.delete', 'throttle:media.delete');
        Route::post('/recipes/{recipe}/media/{media}/publish', [RecipeMediaController::class, 'publish'])->middleware('permission:media.publish');
        Route::post('/recipes/{recipe}/media/reorder', [RecipeMediaController::class, 'reorder'])->middleware('permission:media.upload', 'throttle:media.upload');
        Route::post('/ingredients', [IngredientController::class, 'store'])->middleware('permission:ingredients.create');
        Route::put('/ingredients/{ingredient}', [IngredientController::class, 'update'])->middleware('permission:ingredients.update');
        Route::patch('/ingredients/{ingredient}', [IngredientController::class, 'update'])->middleware('permission:ingredients.update');
        Route::delete('/ingredients/{ingredient}', [IngredientController::class, 'destroy'])->middleware('permission:ingredients.delete');

        Route::middleware('permission:recipes.update')->scopeBindings()->group(function () {
            Route::get('/recipes/{recipe}/ingredients', [AdminRecipeIngredientController::class, 'index']);
            Route::post('/recipes/{recipe}/ingredients', [AdminRecipeIngredientController::class, 'store']);
            Route::patch('/recipes/{recipe}/ingredients/{ingredient}', [AdminRecipeIngredientController::class, 'update']);
            Route::delete('/recipes/{recipe}/ingredients/{ingredient}', [AdminRecipeIngredientController::class, 'destroy']);

            Route::get('/recipes/{recipe}/instructions', [AdminRecipeInstructionController::class, 'index']);
            Route::post('/recipes/{recipe}/instructions', [AdminRecipeInstructionController::class, 'store']);
            Route::patch('/recipes/{recipe}/instructions/{instruction}', [AdminRecipeInstructionController::class, 'update']);
            Route::delete('/recipes/{recipe}/instructions/{instruction}', [AdminRecipeInstructionController::class, 'destroy']);

            Route::get('/recipes/{recipe}/sources', [AdminRecipeSourceController::class, 'index']);
            Route::post('/recipes/{recipe}/sources', [AdminRecipeSourceController::class, 'store']);
            Route::patch('/recipes/{recipe}/sources/{source}', [AdminRecipeSourceController::class, 'update']);
        });

        Route::get('/admin/measurement-units', [AdminMeasurementUnitController::class, 'index'])->middleware('permission:recipes.view');
        Route::post('/admin/roles/assign', [AdminAuthController::class, 'assignRole'])->middleware('permission:roles.manage');

        // Admin profile and security
        Route::patch('/admin/me', [AdminAuthController::class, 'updateProfile'])
            ->middleware('permission:admin.profile.update', 'throttle:admin.profile.update');
        Route::patch('/admin/me/password', [AdminAuthController::class, 'changePassword'])
            ->middleware('permission:admin.profile.update', 'throttle:admin.profile.update');

        // Admin settings (bounded, non-sensitive)
        Route::get('/admin/settings', [SettingsController::class, 'index'])
            ->middleware('permission:settings.view');
        Route::patch('/admin/settings/{key}', [SettingsController::class, 'update'])
            ->middleware('permission:settings.update', 'throttle:settings.update');

        // Admin audit log (super admin only)
        Route::get('/admin/activity', [AuditController::class, 'index'])
            ->middleware('permission:audit.view', 'throttle:audit.view');
    });

    Route::middleware(['reset.sanctum.user', 'auth:sanctum', EnforceAbsoluteSessionLifetime::class, 'customer.suspension'])->group(function () {
        Route::get('/user', [AuthController::class, 'me']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::patch('/me', [AuthController::class, 'updateProfile'])->middleware('throttle:customer.profile.update');

        Route::get('/saved-recipes', [CustomerSavedRecipeController::class, 'index']);
        Route::post('/saved-recipes', [CustomerSavedRecipeController::class, 'store']);
        Route::delete('/saved-recipes/{recipe}', [CustomerSavedRecipeController::class, 'destroy']);

        Route::get('/recipe-history', [CustomerRecipeHistoryController::class, 'index']);
        Route::post('/recipe-history', [CustomerRecipeHistoryController::class, 'store']);
        Route::delete('/recipe-history', [CustomerRecipeHistoryController::class, 'destroy']);

        // Customer pantry
        Route::get('/me/ingredients', [PantryController::class, 'index']);
        Route::post('/me/ingredients', [PantryController::class, 'store'])->middleware('throttle:pantry.write');
        Route::patch('/me/ingredients/{entry}', [PantryController::class, 'update'])->middleware('throttle:pantry.write');
        Route::delete('/me/ingredients/{entry}', [PantryController::class, 'destroy'])->middleware('throttle:pantry.write');

        // Customer ingredient images (temporary, 24-hour retention)
        Route::post('/me/ingredient-images', [IngredientImageController::class, 'store'])->middleware('throttle:ingredient.image.upload');
        Route::delete('/me/ingredient-images/{image}', [IngredientImageController::class, 'destroy'])->middleware('throttle:ingredient.image.upload');

        // Customer recipe recommendations
        Route::post('/recommendations', [RecommendationController::class, '__invoke'])->middleware('throttle:recommendations');
    });

    Route::middleware(['auth:sanctum'])->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
    });

    // Customer password reset (no session required).
    Route::group([], function () {
        Route::post('/auth/password/reset-request', [AuthController::class, 'sendPasswordResetLink'])
            ->name('password.reset.request')
            ->middleware('throttle:password.reset.request');

        Route::post('/auth/password/reset', [AuthController::class, 'resetPassword'])
            ->name('password.reset')
            ->middleware('throttle:password.reset');
    });
});
