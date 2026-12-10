<?php

use App\Http\Controllers\Api\V1\Admin\IngredientController as AdminIngredientController;
use App\Http\Controllers\Api\V1\Admin\MeasurementUnitController as AdminMeasurementUnitController;
use App\Http\Controllers\Api\V1\Admin\RecipeController as AdminRecipeController;
use App\Http\Controllers\Api\V1\Admin\RecipeIngredientController as AdminRecipeIngredientController;
use App\Http\Controllers\Api\V1\Admin\RecipeInstructionController as AdminRecipeInstructionController;
use App\Http\Controllers\Api\V1\Admin\RecipeSourceController as AdminRecipeSourceController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\Customer\RecipeHistoryController as CustomerRecipeHistoryController;
use App\Http\Controllers\Api\V1\Customer\SavedRecipeController as CustomerSavedRecipeController;
use App\Http\Controllers\Api\V1\RecipeController;
use App\Http\Middleware\EnforceAbsoluteSessionLifetime;
use App\Http\Middleware\RequireStatefulSession;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::middleware(['throttle:10,1', RequireStatefulSession::class])->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/auth/register', [AuthController::class, 'register']);
    });

    Route::middleware(['throttle:6,1', RequireStatefulSession::class])->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/auth/login', [AuthController::class, 'login']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
    });

    Route::middleware(['auth:sanctum', EnforceAbsoluteSessionLifetime::class])->group(function () {
        Route::get('/user', [AuthController::class, 'me']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::get('/auth/me', [AuthController::class, 'me']);

        Route::get('/saved-recipes', [CustomerSavedRecipeController::class, 'index']);
        Route::post('/saved-recipes', [CustomerSavedRecipeController::class, 'store']);
        Route::delete('/saved-recipes/{recipe}', [CustomerSavedRecipeController::class, 'destroy']);

        Route::get('/recipe-history', [CustomerRecipeHistoryController::class, 'index']);
        Route::post('/recipe-history', [CustomerRecipeHistoryController::class, 'store']);
        Route::delete('/recipe-history', [CustomerRecipeHistoryController::class, 'destroy']);
    });

    // Public catalog (Step 3): read-only; only published recipes are visible.
    Route::middleware('throttle:120,1')->group(function () {
        Route::get('/categories', [CategoryController::class, 'index']);
        Route::get('/categories/{category:slug}', [CategoryController::class, 'show']);
        Route::get('/recipes', [RecipeController::class, 'index']);
        Route::get('/recipes/{recipe}', [RecipeController::class, 'show']);
    });

    // Catalog management (Step 3): session-authenticated and deny-by-default.
    // Access requires an active admin-role account holding the matching
    // permission grant in role_permissions.
    Route::prefix('admin')
        ->middleware(['auth:sanctum', EnforceAbsoluteSessionLifetime::class, 'throttle:60,1'])
        ->group(function () {
            Route::middleware('can:manage-recipes')->scopeBindings()->group(function () {
                Route::get('/recipes', [AdminRecipeController::class, 'index']);
                Route::post('/recipes', [AdminRecipeController::class, 'store']);
                Route::get('/recipes/{recipe}', [AdminRecipeController::class, 'show']);
                Route::patch('/recipes/{recipe}', [AdminRecipeController::class, 'update']);
                Route::delete('/recipes/{recipe}', [AdminRecipeController::class, 'destroy']);
                Route::post('/recipes/{recipe}/archive', [AdminRecipeController::class, 'archive']);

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

                Route::get('/measurement-units', [AdminMeasurementUnitController::class, 'index']);
            });

            Route::middleware('can:manage-ingredients')->group(function () {
                Route::get('/ingredients', [AdminIngredientController::class, 'index']);
                Route::post('/ingredients', [AdminIngredientController::class, 'store']);
                Route::get('/ingredients/{ingredient}', [AdminIngredientController::class, 'show']);
                Route::patch('/ingredients/{ingredient}', [AdminIngredientController::class, 'update']);
                Route::delete('/ingredients/{ingredient}', [AdminIngredientController::class, 'destroy']);
            });
        });
});
