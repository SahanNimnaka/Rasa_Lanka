<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IngredientIndexRequest;
use App\Http\Requests\Admin\IngredientRequest;
use App\Http\Resources\Admin\IngredientResource;
use App\Http\Responses\ApiResponse;
use App\Models\Ingredient;
use App\Support\AdminActivity;
use App\Support\CaseInsensitiveSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Canonical ingredient management. Requires the manage-ingredients gate.
 */
class IngredientController extends Controller
{
    public function index(IngredientIndexRequest $request): JsonResponse
    {
        $params = $request->validated();
        $query = Ingredient::query()->withCount('recipeIngredients');

        $term = trim((string) ($params['q'] ?? ''));
        if ($term !== '') {
            CaseInsensitiveSearch::apply($query, 'canonical_name', $term);
        }

        if (isset($params['status'])) {
            $query->where('status', $params['status']);
        }

        $paginator = $query
            ->orderBy('normalized_name')
            ->orderBy('id')
            ->paginate($request->perPage())
            ->withQueryString();

        return ApiResponse::paginated(
            $paginator->through(fn (Ingredient $ingredient) => new IngredientResource($ingredient)),
        );
    }

    public function store(IngredientRequest $request): JsonResponse
    {
        $data = $request->validated();

        $ingredient = DB::transaction(function () use ($data, $request): Ingredient {
            $ingredient = Ingredient::query()->create([
                ...$data,
                'normalized_name' => Ingredient::normalizeName($data['canonical_name']),
            ]);
            AdminActivity::record($request, 'ingredient.created', $ingredient);

            return $ingredient;
        });

        return ApiResponse::item(new IngredientResource($ingredient->refresh()->loadCount('recipeIngredients')), 201);
    }

    public function show(Ingredient $ingredient): JsonResponse
    {
        return ApiResponse::item(new IngredientResource($ingredient->loadCount('recipeIngredients')));
    }

    public function update(IngredientRequest $request, Ingredient $ingredient): JsonResponse
    {
        $data = $request->validated();

        if (array_key_exists('canonical_name', $data)) {
            $data['normalized_name'] = Ingredient::normalizeName($data['canonical_name']);
        }

        DB::transaction(function () use ($data, $request, $ingredient): void {
            $ingredient->fill($data)->save();
            AdminActivity::record($request, 'ingredient.updated', $ingredient, ['fields' => array_keys($data)]);
        });

        return ApiResponse::item(new IngredientResource($ingredient->loadCount('recipeIngredients')));
    }

    /**
     * Ingredients referenced by any recipe line are never deleted; they can be
     * marked inactive instead. The database FK also restricts the delete.
     */
    public function destroy(Request $request, Ingredient $ingredient): JsonResponse
    {
        if ($ingredient->recipeIngredients()->exists()) {
            throw new ConflictHttpException('This ingredient is used by recipe ingredient lines and cannot be deleted. Set its status to inactive instead.');
        }

        DB::transaction(function () use ($request, $ingredient): void {
            AdminActivity::record($request, 'ingredient.deleted', $ingredient, [
                'normalized_name' => $ingredient->normalized_name,
            ]);
            $ingredient->delete();
        });

        return ApiResponse::item(null);
    }
}
