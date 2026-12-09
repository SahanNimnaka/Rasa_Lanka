<?php

use App\Http\Controllers\Api\V1\Admin\AdminAuthController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\IngredientController;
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

    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/categories/{category}', [CategoryController::class, 'show']);

    Route::get('/recipes', [RecipeController::class, 'index']);
    Route::get('/recipes/{recipe}', [RecipeController::class, 'show']);

    Route::get('/ingredients', [IngredientController::class, 'index']);
    Route::get('/ingredients/{ingredient}', [IngredientController::class, 'show']);

    Route::post('/admin/auth/login', [AdminAuthController::class, 'login']);
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/admin/auth/logout', [AdminAuthController::class, 'logout']);
        Route::post('/admin/mfa/enrol', [AdminAuthController::class, 'mfaEnrol']);
        Route::post('/admin/mfa/confirm', [AdminAuthController::class, 'mfaConfirm']);
        Route::post('/admin/mfa/recover', [AdminAuthController::class, 'mfaRecover']);
        Route::post('/admin/mfa/verify', [AdminAuthController::class, 'mfaVerify']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/recipes', [RecipeController::class, 'store']);
        Route::put('/recipes/{recipe}', [RecipeController::class, 'update']);
        Route::patch('/recipes/{recipe}', [RecipeController::class, 'update']);
        Route::delete('/recipes/{recipe}', [RecipeController::class, 'destroy']);
        Route::post('/ingredients', [IngredientController::class, 'store']);
        Route::put('/ingredients/{ingredient}', [IngredientController::class, 'update']);
        Route::patch('/ingredients/{ingredient}', [IngredientController::class, 'update']);
    });

    Route::middleware(['auth:sanctum', EnforceAbsoluteSessionLifetime::class])->group(function () {
        Route::get('/user', [AuthController::class, 'me']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::get('/auth/me', [AuthController::class, 'me']);
    });
});
