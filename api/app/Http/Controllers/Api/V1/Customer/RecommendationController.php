<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\RecommendationRequest;
use App\Http\Resources\Customer\RecipeRecommendationResource;
use App\Http\Responses\ApiResponse;
use App\Models\Recipe;
use Illuminate\Http\JsonResponse;

/**
 * Recipe recommendations for the authenticated customer.
 *
 * Matches published recipes against the customer's pantry entries and ranks
 * them by how many of their ingredients the customer already has.
 */
class RecommendationController extends Controller
{
    public function __invoke(RecommendationRequest $request): JsonResponse
    {
        $desiredServings = $request->validated('desired_servings') ?? null;

        $recipes = Recipe::query()
            ->published()
            ->with(['ingredients.ingredient', 'ingredients.parsedUnit', 'category'])
            ->orderByDesc('published_at')
            ->get();

        $recommendations = $recipes
            ->map(fn (Recipe $recipe) => (new RecipeRecommendationResource($recipe))->resolve())
            ->sortByDesc(fn ($item) => $item['match_percent'] ?? 0)
            ->values();

        if ($desiredServings !== null) {
            $recommendations = $recommendations->sortByDesc(
                fn ($item) => (float) ($item['summary']['base_servings'] ?? 0) === (float) $desiredServings ? 1 : 0
            )->values();
        }

        return ApiResponse::collection($recommendations->all());
    }
}
