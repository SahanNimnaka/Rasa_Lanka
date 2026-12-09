<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Recipe\StoreRecipeRequest;
use App\Http\Requests\Recipe\UpdateRecipeRequest;
use App\Http\Resources\RecipeResource;
use App\Models\AdminActivityLog;
use App\Models\Recipe;
use Illuminate\Http\Request;

class RecipeController extends Controller
{
    public function index(Request $request)
    {
        $query = Recipe::query()->with(['category', 'sources', 'ingredients', 'instructions', 'media', 'validationReviews']);

        if ($request->filled('category')) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $request->string('category')));
        }

        if ($request->filled('search')) {
            $term = $request->string('search');
            $query->where(function ($q) use ($term) {
                $q->where('source_title', 'like', "%{$term}%")
                    ->orWhere('display_title', 'like', "%{$term}%");
            });
        }

        if ($request->boolean('published_only', true)) {
            $query->where('publication_status', 'published');
        }

        $recipes = $query->orderBy('id')->paginate(
            min((int) $request->input('per_page', 15), 100)
        );

        return RecipeResource::collection($recipes);
    }

    public function show(Recipe $recipe)
    {
        $this->authorize('view', $recipe);
        $recipe->load(['category', 'sources', 'ingredients.parsedUnit', 'ingredients.ingredient', 'instructions', 'media', 'validationReviews']);

        return new RecipeResource($recipe);
    }

    public function store(StoreRecipeRequest $request)
    {
        $this->authorize('create', Recipe::class);
        $recipe = Recipe::create($request->validated());

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.create',
            'target_type' => 'recipe',
            'target_id' => (string) $recipe->id,
            'context' => ['source_title' => $recipe->source_title, 'category_id' => $recipe->category_id],
        ]);

        return (new RecipeResource($recipe->load(['category', 'sources', 'ingredients', 'instructions', 'media', 'validationReviews'])))
            ->response()->setStatusCode(201);
    }

    public function update(UpdateRecipeRequest $request, Recipe $recipe)
    {
        $this->authorize('update', $recipe);
        $recipe->update($request->validated());

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.update',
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
        $recipe->delete();

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.delete',
            'target_type' => 'recipe',
            'target_id' => (string) $recipe->id,
        ]);

        return response()->noContent();
    }
}
