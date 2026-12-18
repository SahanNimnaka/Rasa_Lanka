<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\RecipeHistory;
use App\Models\RecipeMedia;
use App\Models\Role;
use App\Models\SavedRecipe;
use App\Models\User;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    private const TREND_DAYS = 14;

    public function stats()
    {
        $adminRoles = Role::query()->where('is_admin', true)->pluck('key');
        $customers = User::query()->whereNotIn('role', $adminRoles);

$totalCustomers = (clone $customers)->count();
$activeCustomers = (clone $customers)->where('account_status', 'active')->count();
$suspendedCustomers = (clone $customers)->where('account_status', 'suspended')->count();
        $newCustomers7d = (clone $customers)->where('created_at', '>=', now()->subDays(7))->count();

        $recipesByStatus = Recipe::query()
            ->selectRaw('publication_status, COUNT(*) as total')
            ->groupBy('publication_status')
            ->pluck('total', 'publication_status');
$totalRecipes = (int) $recipesByStatus->sum();
$publishedRecipes = (int) ($recipesByStatus['published'] ?? 0);
$totalRecipeMedia = RecipeMedia::query()->count();

        $since = now()->startOfDay()->subDays(self::TREND_DAYS - 1);
        $signups = (clone $customers)->where('created_at', '>=', $since)->pluck('created_at')
            ->countBy(fn ($date) => Carbon::parse($date)->toDateString());
        $views = RecipeHistory::query()->where('viewed_at', '>=', $since)->pluck('viewed_at')
            ->countBy(fn ($date) => Carbon::parse($date)->toDateString());
        $trend = [];
        for ($i = 0; $i < self::TREND_DAYS; $i++) {
            $day = $since->copy()->addDays($i)->toDateString();
            $trend[] = ['date' => $day, 'signups' => (int) ($signups[$day] ?? 0), 'recipe_views' => (int) ($views[$day] ?? 0)];
        }

        $topSaved = SavedRecipe::query()
            ->selectRaw('recipe_id, COUNT(*) as saves')
            ->groupBy('recipe_id')
            ->orderByDesc('saves')
            ->limit(5)
            ->get();
        $titles = Recipe::query()->whereIn('id', $topSaved->pluck('recipe_id'))->get(['id', 'display_title', 'source_title'])->keyBy('id');

        return response()->json([
            'success' => true,
            'data' => [
                'total_customers' => $totalCustomers,
                'active_customers' => $activeCustomers,
                'suspended_customers' => $suspendedCustomers,
                'new_customers_7d' => $newCustomers7d,
                'total_admins' => User::query()->whereIn('role', $adminRoles)->count(),
                'total_recipes' => $totalRecipes,
                'published_recipes' => $publishedRecipes,
                'draft_recipes' => $totalRecipes - $publishedRecipes,
                'total_recipe_media' => $totalRecipeMedia,
                'total_ingredients' => Ingredient::query()->count(),
                'active_ingredients' => Ingredient::query()->where('status', 'active')->count(),
                'total_categories' => RecipeCategory::query()->count(),
                'total_saves' => SavedRecipe::query()->count(),
                'total_recipe_views' => RecipeHistory::query()->count(),
                'recipes_by_status' => collect(['published', 'draft', 'unpublished', 'archived'])
                    ->map(fn ($s) => ['status' => $s, 'count' => (int) ($recipesByStatus[$s] ?? 0)])->values(),
                'recipes_by_category' => RecipeCategory::query()->withCount('recipes')->orderBy('sort_order')->get()
                    ->map(fn ($c) => ['id' => $c->id, 'name' => $c->name, 'count' => $c->recipes_count])->values(),
                'daily_trend' => $trend,
                'top_saved_recipes' => $topSaved->map(fn ($row) => [
                    'id' => $row->recipe_id,
                    'title' => $titles[$row->recipe_id]?->display_title ?? $titles[$row->recipe_id]?->source_title,
                    'saves' => (int) $row->saves,
                ])->values(),
                'recent_users' => User::query()->with('assignedRole')->latest()->limit(6)->get()
                    ->map(fn (User $u) => [
                        'id' => $u->id,
                        'name' => $u->name,
                        'email' => $u->email,
                        'role' => $u->role,
                        'role_label' => $u->assignedRole?->label,
                        'account_status' => $u->account_status,
                        'created_at' => $u->created_at?->toISOString(),
                    ])->values(),
                'recent_activity' => AdminActivityLog::query()->with('actor:id,name,email')
                    ->whereNotIn('action', ['admin.login_failed', 'admin.login_rate_limited'])
                    ->latest('created_at')->limit(8)->get()
                    ->map(fn (AdminActivityLog $log) => [
                        'id' => $log->id,
                        'action' => $log->action,
                        'target_type' => $log->target_type,
                        'target_id' => $log->target_id,
                        'actor' => $log->actor ? ['id' => $log->actor->id, 'name' => $log->actor->name] : null,
                        'created_at' => $log->created_at?->toISOString(),
                    ])->values(),
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }
}
