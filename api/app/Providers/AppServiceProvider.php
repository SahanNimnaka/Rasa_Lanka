<?php

namespace App\Providers;

use App\Http\Middleware\CheckCustomerSuspension;
use App\Http\Middleware\EnforceIdleSessionLifetime;
use App\Http\Middleware\EnsureMfaVerified;
use App\Http\Middleware\EnsurePermission;
use App\Http\Middleware\PendingMfa;
use App\Http\Middleware\ResetSanctumUserCache;
use App\Support\FrontendUrl;
use Illuminate\Auth\Notifications\ResetPassword;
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
        Route::aliasMiddleware('admin.session.idle', EnforceIdleSessionLifetime::class);
        Route::aliasMiddleware('reset.sanctum.user', ResetSanctumUserCache::class);

        // Password-reset emails open the customer frontend's reset screen, not the POST-only API route.
        ResetPassword::createUrlUsing(
            fn ($notifiable, string $token): string => FrontendUrl::resetPassword($token, $notifiable->getEmailForPasswordReset())
        );

        RateLimiter::for('ingredient.recognition', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
            ];
        });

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

        RateLimiter::for('admin.profile.update', function ($request) {
            return [
                Limit::perMinute(5)->by($request->ip()),
                Limit::perMinute(5)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('settings.update', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('audit.view', function ($request) {
            return [
                Limit::perMinute(30)->by($request->ip()),
                Limit::perMinute(30)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('recipe.create', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('recipe.update', function ($request) {
            return [
                Limit::perMinute(15)->by($request->ip()),
                Limit::perMinute(15)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('recipe.publish', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('recipe.archive', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('media.upload', function ($request) {
            return [
                Limit::perMinute(15)->by($request->ip()),
                Limit::perMinute(15)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('media.delete', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('pantry.write', function ($request) {
            return [
                Limit::perMinute(30)->by($request->ip()),
                Limit::perMinute(30)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('customer.profile.update', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('ingredient.image.upload', function ($request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
                Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()),
            ];
        });

        RateLimiter::for('recommendations', function ($request) {
            return [
                Limit::perMinute(30)->by($request->ip()),
                Limit::perMinute(30)->by($request->user()?->id ?: $request->ip()),
            ];
        });
    }
}
