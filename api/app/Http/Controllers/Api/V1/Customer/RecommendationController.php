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
            ->with(['ingredients.ingredient', 'category'])
            ->orderByDesc('published_at')
            ->get();

        $recommendations = $recipes->map(fn (Recipe $recipe) => new RecipeRecommendationResource($recipe))
            ->sortByDesc(fn ($resource) => $resource->match_percent)
            ->values();

        if ($desiredServings !== null) {
            $recommendations = $recommendations->sortByDesc(fn ($resource) => $resource->summary['base_servings'] === $desiredServings ? 1 : 0);
        }

        return ApiResponse::paginated(
            $recommendations,
        );
    }
}
