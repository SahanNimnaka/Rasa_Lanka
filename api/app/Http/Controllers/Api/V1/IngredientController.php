<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Ingredient\StoreIngredientRequest;
use App\Http\Requests\Ingredient\UpdateIngredientRequest;
use App\Http\Resources\IngredientResource;
use App\Models\AdminActivityLog;
use App\Models\Ingredient;
use Illuminate\Http\Request;

class IngredientController extends Controller
{
    public function index(Request $request)
    {
        $query = Ingredient::query();
        if ($request->filled('search')) {
            $term = $request->string('search');
            $query->where('canonical_name', 'like', "%{$term}%")
                ->orWhere('normalized_name', 'like', "%{$term}%");
        }
        $ingredients = $query->orderBy('canonical_name')->paginate(min((int) $request->input('per_page', 15), 100));

        return IngredientResource::collection($ingredients);
    }

    public function show(Ingredient $ingredient)
    {
        return new IngredientResource($ingredient);
    }

    public function store(StoreIngredientRequest $request)
    {
        $this->authorize('create', Ingredient::class);
        $ingredient = Ingredient::create($request->validated());

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'ingredient.create',
            'target_type' => 'ingredient',
            'target_id' => (string) $ingredient->id,
            'context' => ['canonical_name' => $ingredient->canonical_name, 'normalized_name' => $ingredient->normalized_name],
        ]);

        return (new IngredientResource($ingredient))->response()->setStatusCode(201);
    }

    public function update(UpdateIngredientRequest $request, Ingredient $ingredient)
    {
        $this->authorize('update', $ingredient);
        $ingredient->update($request->validated());

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'ingredient.update',
            'target_type' => 'ingredient',
            'target_id' => (string) $ingredient->id,
            'context' => ['canonical_name' => $ingredient->canonical_name],
        ]);

        return new IngredientResource($ingredient->fresh());
    }

    public function destroy(Ingredient $ingredient)
    {
        $this->authorize('delete', $ingredient);

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'ingredient.delete',
            'target_type' => 'ingredient',
            'target_id' => (string) $ingredient->id,
            'context' => ['canonical_name' => $ingredient->canonical_name],
        ]);

        $ingredient->delete();

        return response()->noContent();
    }
}
