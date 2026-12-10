<?php

namespace App\Providers;

use App\Http\Middleware\CheckCustomerSuspension;
use App\Http\Middleware\EnsureMfaVerified;
use App\Http\Middleware\EnsurePermission;
use App\Http\Middleware\PendingMfa;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Route::aliasMiddleware('mfa.pending', PendingMfa::class);
        Route::aliasMiddleware('mfa.verified', EnsureMfaVerified::class);
        Route::aliasMiddleware('permission', EnsurePermission::class);
        Route::aliasMiddleware('customer.suspension', CheckCustomerSuspension::class);

        RateLimiter::for('admin.login', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
            ];
        });

        RateLimiter::for('admin.mfa', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(60)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('email.verify', function ($request) {
            return [
                Limit::perMinute(5)->by($request->ip()),
            ];
        });

        RateLimiter::for('verification.resend', function ($request) {
            return [
                Limit::perMinute(3)->by($request->ip()),
                Limit::perMinute(3)->by($request->input('email', $request->ip())),
            ];
        });

        RateLimiter::for('password.reset.request', function ($request) {
            return [
                Limit::perMinute(3)->by($request->ip()),
                Limit::perMinute(3)->by($request->input('email', $request->ip())),
            ];
        });

        RateLimiter::for('password.reset', function ($request) {
            return [
                Limit::perMinute(5)->by($request->ip()),
                Limit::perMinute(5)->by($request->input('email', $request->ip())),
            ];
        });
    }
}
