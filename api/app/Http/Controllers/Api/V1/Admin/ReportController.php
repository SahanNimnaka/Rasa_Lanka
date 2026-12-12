<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\RecipeHistory;
use App\Models\Role;
use App\Models\SavedRecipe;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Activity report for a date range. Every figure is counted from the
 * database rows in that range; nothing is estimated.
 */
class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        $to = isset($validated['to']) ? Carbon::parse($validated['to'])->endOfDay() : now()->endOfDay();
        $from = isset($validated['from']) ? Carbon::parse($validated['from'])->startOfDay() : $to->copy()->subDays(29)->startOfDay();
        if ($from->diffInDays($to) > 366) {
            $from = $to->copy()->subDays(366)->startOfDay();
        }

        // Same-length window just before, for "vs previous period".
        $days = (int) ceil($from->diffInDays($to));
        $prevTo = $from->copy()->subSecond();
        $prevFrom = $prevTo->copy()->subDays(max($days, 1) - 1)->startOfDay();

        $adminRoles = Role::query()->where('is_admin', true)->pluck('key');
        $customerQuery = fn () => User::query()->whereNotIn('role', $adminRoles);

        $signups = $customerQuery()->whereBetween('created_at', [$from, $to])->pluck('created_at');
        $views = RecipeHistory::query()->whereBetween('viewed_at', [$from, $to])->get(['recipe_id', 'user_id', 'viewed_at']);
        $saves = SavedRecipe::query()->whereBetween('created_at', [$from, $to])->get(['recipe_id', 'user_id', 'created_at']);
        $actions = AdminActivityLog::query()->whereBetween('created_at', [$from, $to])->get(['action', 'created_at']);

        $daily = $this->daily($from, $to, [
            'signups' => $signups,
            'recipe_views' => $views->pluck('viewed_at'),
            'saves' => $saves->pluck('created_at'),
            'admin_actions' => $actions->pluck('created_at'),
        ]);

        $activeUsers = $views->pluck('user_id')->merge($saves->pluck('user_id'))->unique()->count();

        $totals = [
            'signups' => $signups->count(),
            'recipe_views' => $views->count(),
            'saves' => $saves->count(),
            'active_customers' => $activeUsers,
            'admin_actions' => $actions->count(),
            'recipes_added' => Recipe::query()->whereBetween('created_at', [$from, $to])->count(),
        ];
        $previous = [
            'signups' => $customerQuery()->whereBetween('created_at', [$prevFrom, $prevTo])->count(),
            'recipe_views' => RecipeHistory::query()->whereBetween('viewed_at', [$prevFrom, $prevTo])->count(),
            'saves' => SavedRecipe::query()->whereBetween('created_at', [$prevFrom, $prevTo])->count(),
            'admin_actions' => AdminActivityLog::query()->whereBetween('created_at', [$prevFrom, $prevTo])->count(),
        ];

        $recipeIds = $views->pluck('recipe_id')->merge($saves->pluck('recipe_id'))->unique();
        $recipes = Recipe::query()->with('category:id,name')->whereIn('id', $recipeIds)
            ->get(['id', 'display_title', 'source_title', 'category_id'])->keyBy('id');
        $title = fn ($id) => $recipes->get($id)?->display_title ?? $recipes->get($id)?->source_title ?? "Recipe #{$id}";

        $topViewed = $views->countBy('recipe_id')->sortDesc()->take(10)
            ->map(fn ($count, $id) => ['id' => (int) $id, 'title' => $title($id), 'category' => $recipes->get($id)?->category?->name, 'count' => $count])->values();
        $topSaved = $saves->countBy('recipe_id')->sortDesc()->take(10)
            ->map(fn ($count, $id) => ['id' => (int) $id, 'title' => $title($id), 'category' => $recipes->get($id)?->category?->name, 'count' => $count])->values();

        $categoryNames = RecipeCategory::query()->orderBy('sort_order')->pluck('name', 'id');
        $viewsByCategory = $views->map(fn ($v) => $recipes->get($v->recipe_id)?->category_id)->filter()->countBy();

        $mainIngredients = DB::table('recipe_ingredients')
            ->join('ingredients', 'ingredients.id', '=', 'recipe_ingredients.ingredient_id')
            ->selectRaw('ingredients.canonical_name as name, COUNT(DISTINCT recipe_ingredients.recipe_id) as recipes')
            ->groupBy('ingredients.canonical_name')
            ->orderByDesc('recipes')
            ->limit(10)
            ->get()
            ->map(fn ($row) => ['name' => $row->name, 'count' => (int) $row->recipes]);

        $usersByRole = User::query()->selectRaw('role, COUNT(*) as total')->groupBy('role')->pluck('total', 'role');
        $roleLabels = Role::query()->pluck('label', 'key');

        return response()->json([
            'success' => true,
            'data' => [
                'range' => ['from' => $from->toDateString(), 'to' => $to->toDateString(), 'days' => $days],
                'totals' => $totals,
                'previous' => $previous,
                'daily' => $daily,
                'top_viewed_recipes' => $topViewed,
                'top_saved_recipes' => $topSaved,
                'views_by_category' => $categoryNames->map(fn ($name, $id) => ['name' => $name, 'count' => (int) ($viewsByCategory[$id] ?? 0)])->values(),
                'recipes_by_category' => RecipeCategory::query()->withCount('recipes')->orderBy('sort_order')->get()
                    ->map(fn ($c) => ['name' => $c->name, 'count' => $c->recipes_count])->values(),
                'recipes_by_status' => Recipe::query()->selectRaw('publication_status as status, COUNT(*) as count')
                    ->groupBy('publication_status')->get()->map(fn ($r) => ['name' => $r->status, 'count' => (int) $r->count])->values(),
                'users_by_role' => $usersByRole->map(fn ($count, $role) => ['name' => $roleLabels[$role] ?? $role, 'count' => (int) $count])->values(),
                'users_by_status' => User::query()->selectRaw('account_status as status, COUNT(*) as count')
                    ->groupBy('account_status')->get()->map(fn ($r) => ['name' => $r->status, 'count' => (int) $r->count])->values(),
                'top_ingredients' => $mainIngredients,
                'ingredients_by_status' => Ingredient::query()->selectRaw('status, COUNT(*) as count')->groupBy('status')->get()
                    ->map(fn ($r) => ['name' => $r->status ?? 'active', 'count' => (int) $r->count])->values(),
                'admin_actions_by_type' => $actions->countBy('action')->sortDesc()->take(10)
                    ->map(fn ($count, $action) => ['name' => $action, 'count' => $count])->values(),
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    /**
     * @param  array<string, Collection<int, mixed>>  $series
     * @return list<array<string, int|string>>
     */
    private function daily(Carbon $from, Carbon $to, array $series): array
    {
        $counts = array_map(
            fn (Collection $dates) => $dates->filter()->countBy(fn ($d) => Carbon::parse($d)->toDateString()),
            $series,
        );

        $rows = [];
        for ($day = $from->copy()->startOfDay(); $day->lte($to); $day->addDay()) {
            $key = $day->toDateString();
            $row = ['date' => $key];
            foreach ($counts as $name => $byDay) {
                $row[$name] = (int) ($byDay[$key] ?? 0);
            }
            $rows[] = $row;
        }

        return $rows;
    }
}
