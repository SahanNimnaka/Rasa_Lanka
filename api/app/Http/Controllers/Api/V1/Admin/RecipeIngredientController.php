<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RecipeIngredientLineRequest;
use App\Http\Resources\Admin\AdminRecipeIngredientResource;
use App\Http\Responses\ApiResponse;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Support\AdminActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Ingredient lines belonging to one recipe. Route bindings are scoped, so a
 * line from another recipe returns 404.
 */
class RecipeIngredientController extends Controller
{
    public function index(Recipe $recipe): JsonResponse
    {
        $lines = $recipe->ingredients()->with(['ingredient', 'parsedUnit'])->get();

        return ApiResponse::collection(AdminRecipeIngredientResource::collection($lines)->resolve());
    }

    public function store(RecipeIngredientLineRequest $request, Recipe $recipe): JsonResponse
    {
        $line = DB::transaction(function () use ($request, $recipe): RecipeIngredient {
            $line = $recipe->ingredients()->create($request->validated());
            AdminActivity::record($request, 'recipe_ingredient.created', $line, ['recipe_id' => $recipe->id]);

            return $line;
        });

        return ApiResponse::item(new AdminRecipeIngredientResource($line->refresh()->load(['ingredient', 'parsedUnit'])), 201);
    }

    public function update(RecipeIngredientLineRequest $request, Recipe $recipe, RecipeIngredient $ingredient): JsonResponse
    {
        DB::transaction(function () use ($request, $recipe, $ingredient): void {
            $ingredient->fill($request->validated())->save();
            AdminActivity::record($request, 'recipe_ingredient.updated', $ingredient, [
                'recipe_id' => $recipe->id,
                'fields' => array_keys($request->validated()),
            ]);
        });

        return ApiResponse::item(new AdminRecipeIngredientResource($ingredient->load(['ingredient', 'parsedUnit'])));
    }

    public function destroy(Request $request, Recipe $recipe, RecipeIngredient $ingredient): JsonResponse
    {
        DB::transaction(function () use ($request, $recipe, $ingredient): void {
            AdminActivity::record($request, 'recipe_ingredient.deleted', $ingredient, [
                'recipe_id' => $recipe->id,
                'source_order' => $ingredient->source_order,
            ]);
            $ingredient->delete();
        });

        return ApiResponse::item(null);
    }
}
