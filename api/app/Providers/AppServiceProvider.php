<?php

namespace App\Providers;

use App\Models\Permission;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Numeric-only identifiers: non-numeric values return 404 instead of
        // reaching a bigint lookup (which PostgreSQL rejects with an error).
        Route::patterns([
            'recipe' => '[0-9]+',
            'ingredient' => '[0-9]+',
            'instruction' => '[0-9]+',
            'source' => '[0-9]+',
        ]);

        Gate::define('manage-recipes', fn (User $user): bool => $user->hasPermission(Permission::RECIPES_MANAGE));
        Gate::define('manage-ingredients', fn (User $user): bool => $user->hasPermission(Permission::INGREDIENTS_MANAGE));
    }
}
