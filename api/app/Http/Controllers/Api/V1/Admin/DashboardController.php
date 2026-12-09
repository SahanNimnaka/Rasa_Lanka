<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\User;

class DashboardController extends Controller
{
    public function stats()
    {
        $totalCustomers = User::query()->where('role', 'customer')->count();
        $activeCustomers = User::query()->where('role', 'customer')
            ->where('account_status', 'active')
            ->count();
        $suspendedCustomers = User::query()->where('role', 'customer')
            ->where('account_status', 'suspended')
            ->count();
        $totalRecipes = Recipe::query()->count();
        $publishedRecipes = Recipe::query()->where('publication_status', 'published')->count();
        $draftRecipes = Recipe::query()->whereNotIn('publication_status', ['published'])->count();
        $totalIngredients = Ingredient::query()->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total_customers' => $totalCustomers,
                'active_customers' => $activeCustomers,
                'suspended_customers' => $suspendedCustomers,
                'total_recipes' => $totalRecipes,
                'published_recipes' => $publishedRecipes,
                'draft_recipes' => $draftRecipes,
                'total_ingredients' => $totalIngredients,
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }
}
