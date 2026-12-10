<?php

namespace App\Http\Resources\Catalog;

use App\Models\RecipeIngredient;
use App\Support\DecimalString;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public ingredient line. The original source wording is always returned;
 * parsed values are present only when they were recorded from evidence.
 *
 * @mixin RecipeIngredient
 */
class RecipeIngredientLineResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order' => $this->source_order,
            'name' => $this->source_ingredient_name,
            'ingredient' => $this->ingredientReference(),
            'original_quantity_text' => $this->original_quantity_text,
            'original_unit_text' => $this->original_unit_text,
            'quantity' => $this->quantity(),
            'preparation_note' => $this->preparation_note,
            'required_label' => $this->source_required_label,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function quantity(): array
    {
        $unit = $this->relationLoaded('parsedUnit') ? $this->parsedUnit : null;

        return [
            'kind' => $this->quantity_kind,
            'value' => DecimalString::format($this->quantity_value),
            'upper_bound' => DecimalString::format($this->quantity_upper_bound),
            'unit' => $unit === null ? null : [
                'id' => $unit->id,
                'code' => $unit->code,
                'label' => $unit->label,
                'symbol' => $unit->symbol,
            ],
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    protected function ingredientReference(): ?array
    {
        $ingredient = $this->relationLoaded('ingredient') ? $this->ingredient : null;

        return $ingredient === null ? null : [
            'id' => $ingredient->id,
            'name' => $ingredient->canonical_name,
        ];
    }
}
