<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\Catalog\RecipeIngredientLineResource;
use App\Models\RecipeIngredient;
use Illuminate\Http\Request;

/**
 * @mixin RecipeIngredient
 */
class AdminRecipeIngredientResource extends RecipeIngredientLineResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'recipe_id' => $this->recipe_id,
            'source_order' => $this->source_order,
            'source_line_id' => $this->source_line_id,
            'source_ingredient_name' => $this->source_ingredient_name,
            'source_ingredient_category' => $this->source_ingredient_category,
            'source_is_main_ingredient' => $this->source_is_main_ingredient,
            'ingredient_id' => $this->ingredient_id,
            'ingredient' => $this->ingredientReference(),
            'original_quantity_text' => $this->original_quantity_text,
            'original_unit_text' => $this->original_unit_text,
            'quantity' => $this->quantity(),
            'preparation_note' => $this->preparation_note,
            'source_required_label' => $this->source_required_label,
            'source_notes' => $this->source_notes,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
