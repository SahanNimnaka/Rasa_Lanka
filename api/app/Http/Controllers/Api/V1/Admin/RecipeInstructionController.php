<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RecipeInstructionRequest;
use App\Http\Resources\Admin\AdminRecipeInstructionResource;
use App\Http\Responses\ApiResponse;
use App\Models\Recipe;
use App\Models\RecipeInstruction;
use App\Support\AdminActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Ordered cooking instructions belonging to one recipe.
 */
class RecipeInstructionController extends Controller
{
    public function index(Recipe $recipe): JsonResponse
    {
        return ApiResponse::collection(
            AdminRecipeInstructionResource::collection($recipe->instructions()->get())->resolve(),
        );
    }

    public function store(RecipeInstructionRequest $request, Recipe $recipe): JsonResponse
    {
        $instruction = DB::transaction(function () use ($request, $recipe): RecipeInstruction {
            $instruction = $recipe->instructions()->create($request->validated());
            AdminActivity::record($request, 'recipe_instruction.created', $instruction, ['recipe_id' => $recipe->id]);

            return $instruction;
        });

        return ApiResponse::item(new AdminRecipeInstructionResource($instruction->refresh()), 201);
    }

    public function update(RecipeInstructionRequest $request, Recipe $recipe, RecipeInstruction $instruction): JsonResponse
    {
        DB::transaction(function () use ($request, $recipe, $instruction): void {
            $instruction->fill($request->validated())->save();
            AdminActivity::record($request, 'recipe_instruction.updated', $instruction, [
                'recipe_id' => $recipe->id,
                'fields' => array_keys($request->validated()),
            ]);
        });

        return ApiResponse::item(new AdminRecipeInstructionResource($instruction));
    }

    public function destroy(Request $request, Recipe $recipe, RecipeInstruction $instruction): JsonResponse
    {
        DB::transaction(function () use ($request, $recipe, $instruction): void {
            AdminActivity::record($request, 'recipe_instruction.deleted', $instruction, [
                'recipe_id' => $recipe->id,
                'source_order' => $instruction->source_order,
            ]);
            $instruction->delete();
        });

        return ApiResponse::item(null);
    }
}
