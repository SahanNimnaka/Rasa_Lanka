<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RecipeSourceRequest;
use App\Http\Resources\Admin\AdminRecipeSourceResource;
use App\Http\Responses\ApiResponse;
use App\Models\Recipe;
use App\Models\RecipeSource;
use App\Support\AdminActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * Source provenance for one recipe. There is deliberately no delete
 * operation: provenance is retained, matching the database's restrictive
 * recipe-source foreign key.
 */
class RecipeSourceController extends Controller
{
    public function index(Recipe $recipe): JsonResponse
    {
        return ApiResponse::collection(
            AdminRecipeSourceResource::collection($recipe->sources()->orderBy('id')->get())->resolve(),
        );
    }

    public function store(RecipeSourceRequest $request, Recipe $recipe): JsonResponse
    {
        $source = DB::transaction(function () use ($request, $recipe): RecipeSource {
            $source = $recipe->sources()->create($request->validated());
            AdminActivity::record($request, 'recipe_source.created', $source, ['recipe_id' => $recipe->id]);

            return $source;
        });

        return ApiResponse::item(new AdminRecipeSourceResource($source->refresh()), 201);
    }

    public function update(RecipeSourceRequest $request, Recipe $recipe, RecipeSource $source): JsonResponse
    {
        DB::transaction(function () use ($request, $recipe, $source): void {
            $source->fill($request->validated())->save();
            AdminActivity::record($request, 'recipe_source.updated', $source, [
                'recipe_id' => $recipe->id,
                'fields' => array_keys($request->validated()),
            ]);
        });

        return ApiResponse::item(new AdminRecipeSourceResource($source));
    }
}
