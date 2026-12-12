<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\RecordRecipeViewRequest;
use App\Http\Resources\Customer\RecipeHistoryResource;
use App\Http\Responses\ApiResponse;
use App\Models\Recipe;
use App\Models\RecipeHistory;
use Illuminate\Http\JsonResponse;

/**
 * Recipe viewing history for the authenticated customer.
 */
class RecipeHistoryController extends Controller
{
    public function index(): JsonResponse
    {
        $history = RecipeHistory::query()
            ->where('user_id', auth()->id())
            // Recipes that were unpublished or archived after being saved/viewed are hidden,
            // matching the public catalogue (the rows are kept and reappear if republished).
            ->whereHas('recipe', fn ($recipe) => $recipe->published())
            ->with(['recipe.category', 'recipe.publicImages'])
            ->orderByDesc('viewed_at')
            ->paginate(15);

        return ApiResponse::paginated(
            $history->through(fn (RecipeHistory $entry) => new RecipeHistoryResource($entry)),
        );
    }

    public function store(RecordRecipeViewRequest $request): JsonResponse
    {
        $recipe = Recipe::query()
            ->published()
            ->findOrFail($request->validated('recipe_id'));

        $entry = RecipeHistory::query()->updateOrCreate(
            ['user_id' => auth()->id(), 'recipe_id' => $recipe->id],
            ['viewed_at' => now()],
        );

        return ApiResponse::item(new RecipeHistoryResource($entry->load(['recipe.category', 'recipe.publicImages'])), 201);
    }

    public function destroy(): JsonResponse
    {
        RecipeHistory::query()
            ->where('user_id', auth()->id())
            ->delete();

        return ApiResponse::item(null);
    }
}
