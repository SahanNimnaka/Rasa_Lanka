<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Ingredient\StoreIngredientRequest;
use App\Http\Requests\Ingredient\UpdateIngredientRequest;
use App\Http\Resources\IngredientResource;
use App\Models\AdminActivityLog;
use App\Models\Ingredient;
use App\Support\CaseInsensitiveSearch;
use App\Support\CatalogImages;
use App\Support\Nutrition;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class IngredientController extends Controller
{
    public function index(Request $request)
    {
        $query = Ingredient::query();

        $term = trim((string) $request->input('search', ''));
        if ($term !== '') {
            CaseInsensitiveSearch::apply($query, 'canonical_name', $term);
        }

        $ingredients = $query->orderBy('canonical_name')->paginate(min((int) $request->input('per_page', 15), 100));

        return IngredientResource::collection($ingredients);
    }

    public function show(Ingredient $ingredient)
    {
        Nutrition::load(fn () => $ingredient->load('nutrition'));

        return new IngredientResource($ingredient);
    }

    public function store(StoreIngredientRequest $request)
    {
        $this->authorize('create', Ingredient::class);

        $data = $request->validated();

        $ingredient = DB::transaction(function () use ($data): Ingredient {
            $ingredient = Ingredient::query()->create([
                ...$data,
                'normalized_name' => Ingredient::normalizeName($data['canonical_name']),
            ]);
            AdminActivityLog::create([
                'actor_id' => auth()->id(),
                'action' => 'ingredient.create',
                'target_type' => 'ingredient',
                'target_id' => (string) $ingredient->id,
                'context' => ['canonical_name' => $ingredient->canonical_name, 'normalized_name' => $ingredient->normalized_name],
            ]);

            return $ingredient;
        });

        return (new IngredientResource($ingredient))->response()->setStatusCode(201);
    }

    public function update(UpdateIngredientRequest $request, Ingredient $ingredient)
    {
        $this->authorize('update', $ingredient);

        $data = $request->validated();

        if (array_key_exists('canonical_name', $data)) {
            $data['normalized_name'] = Ingredient::normalizeName($data['canonical_name']);

            $taken = Ingredient::query()
                ->where('normalized_name', $data['normalized_name'])
                ->whereKeyNot($ingredient->id)
                ->exists();
            if ($taken) {
                throw ValidationException::withMessages([
                    'canonical_name' => ['An ingredient with this name already exists.'],
                ]);
            }
        }

        DB::transaction(function () use ($data, $ingredient): void {
            $ingredient->update($data);
            AdminActivityLog::create([
                'actor_id' => auth()->id(),
                'action' => 'ingredient.update',
                'target_type' => 'ingredient',
                'target_id' => (string) $ingredient->id,
                'context' => ['canonical_name' => $ingredient->canonical_name],
            ]);
        });

        return new IngredientResource($ingredient->fresh());
    }

    public function destroy(Ingredient $ingredient)
    {
        $this->authorize('delete', $ingredient);

        if ($ingredient->recipeIngredients()->exists()) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'conflict',
                    'message' => 'This ingredient is used by recipe ingredient lines and cannot be deleted. Set its status to inactive instead.',
                ],
                'meta' => ['api_version' => 'v1'],
            ], 409);
        }

        DB::transaction(function () use ($ingredient): void {
            AdminActivityLog::create([
                'actor_id' => auth()->id(),
                'action' => 'ingredient.delete',
                'target_type' => 'ingredient',
                'target_id' => (string) $ingredient->id,
                'context' => ['canonical_name' => $ingredient->canonical_name],
            ]);

            $ingredient->delete();
        });
        CatalogImages::delete('ingredient', $ingredient->id);

        return response()->noContent();
    }
}
