<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveNutritionRequest;
use App\Models\AdminActivityLog;
use App\Models\Ingredient;
use App\Models\NutritionFact;
use App\Models\Recipe;
use App\Support\CaseInsensitiveSearch;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * Short descriptions and nutrition values of ingredients (per 100 g) and
 * recipes (per serving). The lists include items without nutrition, so an
 * admin can see what is missing and add it.
 */
class NutritionController extends Controller
{
    public function ingredients(Request $request): JsonResponse
    {
        return $this->list($request, Ingredient::query(), 'canonical_name', 'canonical_name');
    }

    public function recipes(Request $request): JsonResponse
    {
        return $this->list($request, Recipe::query(), "coalesce(display_title, '') || ' ' || source_title", 'id');
    }

    public function saveIngredient(SaveNutritionRequest $request, Ingredient $ingredient): JsonResponse
    {
        return $this->save($request, $ingredient);
    }

    public function saveRecipe(SaveNutritionRequest $request, Recipe $recipe): JsonResponse
    {
        return $this->save($request, $recipe);
    }

    public function destroyIngredient(Ingredient $ingredient): Response
    {
        return $this->destroy($ingredient);
    }

    public function destroyRecipe(Recipe $recipe): Response
    {
        return $this->destroy($recipe);
    }

    private function list(Request $request, Builder $query, string $searchColumn, string $orderBy): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'has_nutrition' => ['nullable', 'in:yes,no'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $term = trim($filters['search'] ?? '');
        if ($term !== '') {
            $query->where(fn ($q) => CaseInsensitiveSearch::apply($q, $searchColumn, $term));
        }
        match ($filters['has_nutrition'] ?? null) {
            'yes' => $query->has('nutrition'),
            'no' => $query->doesntHave('nutrition'),
            default => null,
        };

        $page = $query->with('nutrition')->orderBy($orderBy)->paginate((int) ($filters['per_page'] ?? 20));

        return response()->json([
            'success' => true,
            'data' => $page->getCollection()->map(fn ($subject) => $this->present($subject))->values(),
            'meta' => [
                'api_version' => 'v1',
                'pagination' => [
                    'current_page' => $page->currentPage(),
                    'per_page' => $page->perPage(),
                    'total' => $page->total(),
                    'last_page' => $page->lastPage(),
                    'from' => $page->firstItem(),
                    'to' => $page->lastItem(),
                ],
            ],
        ]);
    }

    private function save(SaveNutritionRequest $request, Ingredient|Recipe $subject): JsonResponse
    {
        $data = $request->validated();

        $created = DB::transaction(function () use ($data, $subject): bool {
            if (array_key_exists('description', $data)) {
                $this->saveDescription($subject, $data['description']);
            }
            $fact = $subject->nutrition()->updateOrCreate([], Arr::except($data, 'description'));
            $this->log($fact->wasRecentlyCreated ? 'nutrition.create' : 'nutrition.update', $subject);

            return $fact->wasRecentlyCreated;
        });

        return response()->json([
            'success' => true,
            'data' => $this->present($subject->fresh('nutrition')),
            'meta' => ['api_version' => 'v1'],
        ], $created ? 201 : 200);
    }

    private function destroy(Ingredient|Recipe $subject): Response
    {
        $fact = $subject->nutrition()->firstOrFail();

        DB::transaction(function () use ($fact, $subject): void {
            $fact->delete();
            $this->log('nutrition.delete', $subject);
        });

        return response()->noContent();
    }

    private function saveDescription(Ingredient|Recipe $subject, ?string $description): void
    {
        if ($subject instanceof Ingredient) {
            $subject->update(['description' => $description]);

            return;
        }

        // The recipe's original text stays untouched; only a different text is stored.
        $subject->update([
            'display_description' => $description === $subject->source_description ? null : $description,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function present(Ingredient|Recipe $subject): array
    {
        $isRecipe = $subject instanceof Recipe;
        $fact = $subject->nutrition;

        return [
            'id' => $subject->id,
            'name' => $this->nameOf($subject),
            'description' => $isRecipe
                ? ($subject->display_description ?? $subject->source_description)
                : $subject->description,
            'basis' => $isRecipe ? 'per_serving' : 'per_100g',
            'nutrition' => $fact === null ? null : [
                ...$fact->only(NutritionFact::NUTRIENTS),
                'food_name' => $fact->food_name,
                'source' => $fact->source,
                'confidence' => $fact->confidence,
                'salt_not_counted' => (bool) $fact->salt_not_counted,
                'notes' => $fact->notes,
                'updated_at' => $fact->updated_at?->toISOString(),
            ],
        ];
    }

    private function nameOf(Ingredient|Recipe $subject): string
    {
        return $subject instanceof Recipe
            ? ($subject->display_title ?? $subject->source_title)
            : $subject->canonical_name;
    }

    private function log(string $action, Ingredient|Recipe $subject): void
    {
        AdminActivityLog::create([
            'actor_id' => Auth::id(),
            'action' => $action,
            'target_type' => $subject instanceof Recipe ? 'recipe' : 'ingredient',
            'target_id' => (string) $subject->id,
            'context' => ['name' => $this->nameOf($subject)],
        ]);
    }
}
