<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminRecipeIndexRequest;
use App\Http\Requests\Admin\StoreRecipeRequest;
use App\Http\Requests\Admin\UpdateRecipeRequest;
use App\Http\Resources\Admin\AdminRecipeResource;
use App\Http\Responses\ApiResponse;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Queries\RecipeListQuery;
use App\Support\AdminActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Administrative recipe management. Requires the manage-recipes gate.
 * Publication/unpublication is intentionally not part of Step 3.
 */
class RecipeController extends Controller
{
    private const CHILD_KEYS = ['ingredients', 'instructions', 'sources'];

    public function index(AdminRecipeIndexRequest $request): JsonResponse
    {
        $query = Recipe::query()
            ->with('category')
            ->withCount(['ingredients', 'instructions', 'sources']);
        RecipeListQuery::apply($query, $request->validated(), 'created_at');

        $paginator = $query->paginate($request->perPage())->withQueryString();

        return ApiResponse::paginated(
            $paginator->through(fn (Recipe $recipe) => new AdminRecipeResource($recipe)),
        );
    }

    public function store(StoreRecipeRequest $request): JsonResponse
    {
        $data = $request->validated();

        $recipe = DB::transaction(function () use ($data, $request): Recipe {
            $attributes = Arr::except($data, ['category', ...self::CHILD_KEYS]);
            $attributes['category_id'] = $this->categoryId($data['category']);

            $recipe = Recipe::query()->create($attributes);
            $recipe->ingredients()->createMany($data['ingredients'] ?? []);
            $recipe->instructions()->createMany($data['instructions'] ?? []);
            $recipe->sources()->createMany($data['sources'] ?? []);

            AdminActivity::record($request, 'recipe.created', $recipe, [
                'fields' => array_keys(Arr::except($data, self::CHILD_KEYS)),
                'ingredient_lines' => count($data['ingredients'] ?? []),
                'instructions' => count($data['instructions'] ?? []),
                'sources' => count($data['sources'] ?? []),
            ]);

            return $recipe;
        });

        // refresh() picks up database defaults such as publication_status.
        return ApiResponse::item(new AdminRecipeResource($this->loadDetail($recipe->refresh())), 201);
    }

    public function show(Recipe $recipe): JsonResponse
    {
        return ApiResponse::item(new AdminRecipeResource($this->loadDetail($recipe)));
    }

    public function update(UpdateRecipeRequest $request, Recipe $recipe): JsonResponse
    {
        $data = $request->validated();
        $attributes = Arr::except($data, ['category']);

        if (array_key_exists('category', $data)) {
            $attributes['category_id'] = $this->categoryId($data['category']);
        }

        DB::transaction(function () use ($recipe, $attributes, $request): void {
            $recipe->fill($attributes)->save();

            $changed = array_values(array_diff(array_keys($recipe->getChanges()), ['updated_at']));
            if ($changed !== []) {
                AdminActivity::record($request, 'recipe.updated', $recipe, ['fields' => $changed]);
            }
        });

        return ApiResponse::item(new AdminRecipeResource($this->loadDetail($recipe)));
    }

    /**
     * Archiving hides a recipe from the public catalog while keeping all of
     * its content, sources and history. Repeating the request is harmless.
     */
    public function archive(Request $request, Recipe $recipe): JsonResponse
    {
        if ($recipe->publication_status !== 'archived') {
            DB::transaction(function () use ($recipe, $request): void {
                $previous = $recipe->publication_status;
                $recipe->forceFill([
                    'publication_status' => 'archived',
                    'archived_at' => now(),
                ])->save();

                AdminActivity::record($request, 'recipe.archived', $recipe, ['previous_status' => $previous]);
            });
        }

        return ApiResponse::item(new AdminRecipeResource($this->loadDetail($recipe)));
    }

    /**
     * Permanent deletion is limited to draft recipes that hold no source
     * provenance, media or review history. Anything else must be archived.
     */
    public function destroy(Request $request, Recipe $recipe): JsonResponse
    {
        if ($recipe->publication_status !== 'draft') {
            throw new ConflictHttpException('Only draft recipes can be deleted. Archive this recipe instead.');
        }

        if ($recipe->sources()->exists() || $recipe->media()->exists() || $recipe->validationReviews()->exists()) {
            throw new ConflictHttpException('This recipe has source, media or review records and cannot be deleted. Archive it instead.');
        }

        DB::transaction(function () use ($recipe, $request): void {
            AdminActivity::record($request, 'recipe.deleted', $recipe, [
                'source_recipe_id' => $recipe->source_recipe_id,
            ]);
            $recipe->delete();
        });

        return ApiResponse::item(null);
    }

    private function categoryId(string $slug): int
    {
        return (int) RecipeCategory::query()->where('slug', $slug)->valueOrFail('id');
    }

    private function loadDetail(Recipe $recipe): Recipe
    {
        return $recipe->load([
            'category',
            'ingredients.ingredient',
            'ingredients.parsedUnit',
            'instructions',
            'sources' => fn ($query) => $query->orderBy('id'),
        ])->loadCount(['ingredients', 'instructions', 'sources']);
    }
}
