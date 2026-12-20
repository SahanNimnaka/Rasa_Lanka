<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Recipe\StoreRecipeRequest;
use App\Http\Requests\Recipe\UpdateRecipeRequest;
use App\Http\Resources\Catalog\RecipeDetailResource;
use App\Http\Resources\Catalog\RecipeSummaryResource;
use App\Http\Resources\RecipeResource;
use App\Models\AdminActivityLog;
use App\Models\Recipe;
use App\Support\CaseInsensitiveSearch;
use App\Support\FileDeletionQueue;
use App\Support\MediaStorage;
use App\Support\Nutrition;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RecipeController extends Controller
{
    public function index(Request $request)
    {
        // The summary resource only reads the category relation.
        $query = Recipe::query()->with(['category', 'publicImages']);

        // Public catalog: only published, non-archived recipes are ever visible.
        // Query parameters must never allow anonymous users to override this.
        $query->published();

        if ($request->filled('category')) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $request->string('category')));
        }

        // Recipes that use one catalogue ingredient (customer ingredient detail).
        // Non-numeric values are ignored rather than rejected.
        $ingredientId = $request->input('ingredient');
        if (is_scalar($ingredientId) && ctype_digit((string) $ingredientId)) {
            $query->whereHas('ingredients', fn ($q) => $q->where('ingredient_id', (int) $ingredientId));
        }

        $term = trim((string) $request->input('search', ''));
        if ($term !== '') {
            // Case-insensitive on PostgreSQL and SQLite; LIKE wildcards in the term are literal.
            $query->where(fn ($q) => CaseInsensitiveSearch::apply(
                $q,
                "coalesce(display_title, '') || ' ' || source_title",
                $term,
            ));
        }

        $recipes = $query->orderBy('id')->paginate(
            max(1, min((int) $request->input('per_page', 15), 100))
        );

        return RecipeSummaryResource::collection($recipes);
    }

    public function show(Recipe $recipe)
    {
        $this->authorize('view', $recipe);
        $recipe->load([
            'category', 'sources', 'ingredients.parsedUnit', 'ingredients.ingredient', 'instructions',
            // Customers only see media an admin has finished and published.
            'media' => fn ($query) => $query->where('status', 'ready')->whereNotNull('published_at'),
            'publicImages', 'validationReviews',
        ]);

        Nutrition::load(fn () => $recipe->load(['nutrition', 'ingredients.ingredient.nutrition']));

        return new RecipeDetailResource($recipe);
    }

    public function store(StoreRecipeRequest $request)
    {
        $this->authorize('create', Recipe::class);

        $validated = $request->validated();

        $recipe = DB::transaction(function () use ($validated): Recipe {
            $hasIngredients = array_key_exists('ingredients', $validated);
            $ingredientData = $hasIngredients ? $validated['ingredients'] : null;
            unset($validated['ingredients']);
            if (array_key_exists('yield_basis', $validated) && $validated['yield_basis'] === null) {
                $validated['yield_basis'] = 'unknown';
            }

            $recipe = Recipe::create($validated);

            if ($hasIngredients) {
                $this->saveRecipeIngredients($recipe, $ingredientData);
            }

            AdminActivityLog::create([
                'actor_id' => auth()->id(),
                'action' => 'recipe.create',
                'target_type' => 'recipe',
                'target_id' => (string) $recipe->id,
                'context' => ['source_title' => $recipe->source_title, 'category_id' => $recipe->category_id],
            ]);

            return $recipe;
        });

        return (new RecipeResource($recipe->load(['category', 'sources', 'ingredients.parsedUnit', 'ingredients.ingredient', 'instructions', 'media', 'validationReviews'])))
            ->response()->setStatusCode(201);
    }

    public function update(UpdateRecipeRequest $request, Recipe $recipe)
    {
        $this->authorize('update', $recipe);

        $validated = $request->validated();

        DB::transaction(function () use ($recipe, $validated): void {
            $hasIngredients = array_key_exists('ingredients', $validated);
            $ingredientData = $hasIngredients ? $validated['ingredients'] : null;
            unset($validated['ingredients']);
            if (array_key_exists('yield_basis', $validated) && $validated['yield_basis'] === null) {
                $validated['yield_basis'] = 'unknown';
            }

            $recipe->update($validated);

            if ($hasIngredients) {
                $this->saveRecipeIngredients($recipe, $ingredientData);
            }

            AdminActivityLog::create([
                'actor_id' => auth()->id(),
                'action' => 'recipe.update',
                'target_type' => 'recipe',
                'target_id' => (string) $recipe->id,
                'context' => ['source_title' => $recipe->source_title],
            ]);
        });

        return new RecipeResource($recipe->fresh()->load(['category', 'sources', 'ingredients.parsedUnit', 'ingredients.ingredient', 'instructions', 'media', 'validationReviews']));
    }

    public function publish(Request $request, Recipe $recipe)
    {
        $this->authorize('publish', $recipe);

        if ($recipe->publication_status === 'archived') {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'validation_failed', 'message' => 'Cannot publish an archived recipe. Restore it first.'],
                'meta' => ['api_version' => 'v1'],
            ], 422);
        }

        $recipe->update([
            'publication_status' => 'published',
            'published_at' => now(),
        ]);

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.publish',
            'target_type' => 'recipe',
            'target_id' => (string) $recipe->id,
            'context' => ['source_title' => $recipe->source_title],
        ]);

        return new RecipeResource($recipe->fresh()->load(['category', 'sources', 'ingredients', 'instructions', 'media', 'validationReviews']));
    }

    public function unpublish(Request $request, Recipe $recipe)
    {
        $this->authorize('unpublish', $recipe);

        $recipe->update([
            'publication_status' => 'unpublished',
            'published_at' => null,
        ]);

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.unpublish',
            'target_type' => 'recipe',
            'target_id' => (string) $recipe->id,
            'context' => ['source_title' => $recipe->source_title],
        ]);

        return new RecipeResource($recipe->fresh()->load(['category', 'sources', 'ingredients', 'instructions', 'media', 'validationReviews']));
    }

    public function restore(Request $request, Recipe $recipe)
    {
        $this->authorize('restore', $recipe);

        if ($recipe->publication_status !== 'archived') {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'validation_failed', 'message' => 'Only archived recipes can be restored.'],
                'meta' => ['api_version' => 'v1'],
            ], 422);
        }

        $recipe->update([
            'publication_status' => 'draft',
            'archived_at' => null,
        ]);

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.restore',
            'target_type' => 'recipe',
            'target_id' => (string) $recipe->id,
            'context' => ['source_title' => $recipe->source_title],
        ]);

        return new RecipeResource($recipe->fresh()->load(['category', 'sources', 'ingredients', 'instructions', 'media', 'validationReviews']));
    }

    public function destroy(Recipe $recipe)
    {
        $this->authorize('delete', $recipe);
        if ($recipe->publication_status !== 'archived') {
            $recipe->update(['publication_status' => 'archived', 'archived_at' => now()]);

            AdminActivityLog::create([
                'actor_id' => auth()->id(),
                'action' => 'recipe.archive',
                'target_type' => 'recipe',
                'target_id' => (string) $recipe->id,
                'context' => ['source_title' => $recipe->source_title],
            ]);

            return response()->json(['success' => true, 'data' => ['archived' => true], 'meta' => ['api_version' => 'v1']]);
        }
        $storedFiles = $recipe->media()->whereNotNull('storage_key')->pluck('storage_key')->all();

        $pending = DB::transaction(function () use ($recipe, $storedFiles) {
            // Recorded in the same transaction: if it rolls back, the recipe
            // and its files stay; if it commits, no file is lost track of.
            $pending = FileDeletionQueue::record(MediaStorage::diskName(), $storedFiles, 'recipe.delete');

            // These rows block deletion on purpose; removing the recipe for good removes them too.
            $recipe->media()->delete();
            $recipe->sources()->delete();
            $recipe->validationReviews()->delete();
            $recipe->delete();

            AdminActivityLog::create([
                'actor_id' => auth()->id(),
                'action' => 'recipe.delete',
                'target_type' => 'recipe',
                'target_id' => (string) $recipe->id,
                'context' => ['source_title' => $recipe->source_title],
            ]);

            return $pending;
        });

        // Files that cannot be deleted now stay recorded; media:purge-pending
        // retries them hourly.
        FileDeletionQueue::process($pending);

        return response()->noContent();
    }

    private function saveRecipeIngredients(Recipe $recipe, array $ingredientData): void
    {
        // Remove existing ingredients not in the new set (by source_order)
        $existingOrders = $recipe->ingredients()->pluck('source_order')->toArray();
        $newOrders = array_filter(array_map(fn ($item) => $item['source_order'] ?? null, $ingredientData));

        foreach ($existingOrders as $order) {
            if (! in_array($order, $newOrders)) {
                $recipe->ingredients()->where('source_order', $order)->delete();
            }
        }

        foreach ($ingredientData as $index => $ingredient) {
            $sourceOrder = $ingredient['source_order'] ?? ($index + 1);

            $recipe->ingredients()->updateOrCreate(
                ['recipe_id' => $recipe->id, 'source_order' => $sourceOrder],
                [
                    'ingredient_id' => $ingredient['ingredient_id'] ?? null,
                    'source_line_id' => $ingredient['source_line_id'] ?? null,
                    'source_ingredient_name' => $ingredient['source_ingredient_name'] ?? '',
                    'source_ingredient_category' => $ingredient['source_ingredient_category'] ?? null,
                    'source_is_main_ingredient' => $ingredient['source_is_main_ingredient'] ?? false,
                    'original_quantity_text' => $ingredient['original_quantity_text'] ?? null,
                    'original_unit_text' => $ingredient['original_unit_text'] ?? null,
                    'quantity_kind' => $ingredient['quantity_kind'] ?? 'unspecified',
                    'quantity_value' => $ingredient['quantity_value'] ?? null,
                    'quantity_upper_bound' => $ingredient['quantity_upper_bound'] ?? null,
                    'parsed_unit_id' => $ingredient['parsed_unit_id'] ?? null,
                    'preparation_note' => $ingredient['preparation_note'] ?? null,
                    'source_required_label' => $ingredient['source_required_label'] ?? null,
                    'source_notes' => $ingredient['source_notes'] ?? null,
                ]
            );
        }
    }
}
