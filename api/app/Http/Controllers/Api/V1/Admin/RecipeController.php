<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\RecipeResource;
use App\Models\Recipe;
use Illuminate\Http\Request;

class RecipeController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('viewAny', Recipe::class);

        $query = Recipe::query()->with(['category', 'sources', 'ingredients', 'instructions', 'media', 'validationReviews']);

        if ($request->filled('search')) {
            $term = $request->string('search');
            $query->where(function ($q) use ($term) {
                $q->where('source_title', 'like', "%{$term}%")
                    ->orWhere('display_title', 'like', "%{$term}%");
            });
        }

        if ($request->filled('publication_status')) {
            $query->where('publication_status', $request->string('publication_status'));
        }

        if ($request->filled('category')) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $request->string('category')));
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
}
