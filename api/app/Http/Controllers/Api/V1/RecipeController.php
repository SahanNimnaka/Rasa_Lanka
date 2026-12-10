<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\RecipeIndexRequest;
use App\Http\Resources\Catalog\RecipeDetailResource;
use App\Http\Resources\Catalog\RecipeSummaryResource;
use App\Http\Responses\ApiResponse;
use App\Models\Recipe;
use App\Queries\RecipeListQuery;
use Illuminate\Http\JsonResponse;

/**
 * Public catalog: only published, non-archived recipes are visible. Draft,
 * unpublished and archived recipes return 404 so their existence is not
 * disclosed.
 */
class RecipeController extends Controller
{
    public function index(RecipeIndexRequest $request): JsonResponse
    {
        $query = Recipe::query()->published()->with('category');
        RecipeListQuery::apply($query, $request->validated(), 'published_at');

        $paginator = $query->paginate($request->perPage())->withQueryString();

        return ApiResponse::paginated(
            $paginator->through(fn (Recipe $recipe) => new RecipeSummaryResource($recipe)),
        );
    }

    public function show(int $recipe): JsonResponse
    {
        $model = Recipe::query()
            ->published()
            ->with([
                'category',
                'ingredients.ingredient',
                'ingredients.parsedUnit',
                'instructions',
                'sources' => fn ($query) => $query->orderBy('id'),
            ])
            ->findOrFail($recipe);

        return ApiResponse::item(new RecipeDetailResource($model));
    }
}
