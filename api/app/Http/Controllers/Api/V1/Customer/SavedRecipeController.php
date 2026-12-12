<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\SaveRecipeRequest;
use App\Http\Resources\Customer\SavedRecipeResource;
use App\Http\Responses\ApiResponse;
use App\Models\Recipe;
use App\Models\SavedRecipe;
use Illuminate\Http\JsonResponse;

/**
 * Saved recipes for the authenticated customer.
 */
class SavedRecipeController extends Controller
{
    public function index(): JsonResponse
    {
        $saved = SavedRecipe::query()
            ->where('user_id', auth()->id())
            // Recipes that were unpublished or archived after being saved/viewed are hidden,
            // matching the public catalogue (the rows are kept and reappear if republished).
            ->whereHas('recipe', fn ($recipe) => $recipe->published())
            ->with(['recipe.category', 'recipe.publicImages'])
            ->orderByDesc('created_at')
            ->paginate(15);

        return ApiResponse::paginated(
            $saved->through(fn (SavedRecipe $saved) => new SavedRecipeResource($saved)),
        );
    }

    public function store(SaveRecipeRequest $request): JsonResponse
    {
        $recipe = Recipe::query()
            ->published()
            ->findOrFail($request->validated('recipe_id'));

        $saved = SavedRecipe::query()->firstOrCreate([
            'user_id' => auth()->id(),
            'recipe_id' => $recipe->id,
        ]);

        return ApiResponse::item(new SavedRecipeResource($saved->load(['recipe.category', 'recipe.publicImages'])), 201);
    }

    public function destroy(Recipe $recipe): JsonResponse
    {
        SavedRecipe::query()
            ->where('user_id', auth()->id())
            ->where('recipe_id', $recipe->id)
            ->delete();

        return ApiResponse::item(null);
    }
}
