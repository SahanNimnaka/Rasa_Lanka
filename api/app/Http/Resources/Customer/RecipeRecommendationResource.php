<?php

namespace App\Http\Resources\Customer;

use App\Http\Resources\Catalog\RecipeIngredientLineResource;
use App\Http\Resources\Catalog\RecipeSummaryResource;
use App\Models\PantryEntry;
use App\Models\Recipe;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A published recipe annotated with recommendation metadata: how many of its
 * ingredients the customer has in their pantry, which are missing, and a
 * match percentage.
 *
 * @mixin Recipe
 */
class RecipeRecommendationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var Recipe $this */
        $pantryIngredientIds = PantryEntry::query()
            ->where('user_id', auth()->id())
            ->pluck('ingredient_id')
            ->toArray();

        $recipeIngredients = $this->whenLoaded('ingredients');
        $matched = [];
        $missing = [];

        foreach ($recipeIngredients as $line) {
            $ingredientId = $line->ingredient_id;
            $inPantry = in_array($ingredientId, $pantryIngredientIds, true);

            $entry = [
                'id' => $line->id,
                'name' => $line->source_ingredient_name,
                'ingredient_id' => $ingredientId,
                'ingredient_name' => $line->ingredient === null ? null : $line->ingredient->canonical_name,
                'quantity' => (new RecipeIngredientLineResource($line))->toArray($request)['quantity'],
                'required_label' => $line->source_required_label,
            ];

            if ($inPantry) {
                $matched[] = $entry;
            } else {
                $missing[] = $entry;
            }
        }

        $ingredientCount = count($recipeIngredients);
        $matchCount = count($matched);
        $matchPercent = $ingredientCount === 0 ? 0 : round(($matchCount / $ingredientCount) * 100);

        return [
            'id' => $this->id,
            'name' => $this->display_title ?? $this->source_title,
            'summary' => new RecipeSummaryResource($this),
            'match_percent' => $matchPercent,
            'matched_count' => $matchCount,
            'missing_count' => count($missing),
            'ingredient_count' => $ingredientCount,
            'matched_ingredients' => $matched,
            'missing_ingredients' => $missing,
        ];
    }
}
