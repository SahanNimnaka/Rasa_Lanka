<?php

use App\Http\Controllers\Api\V1\AuthController;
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
    });
});
