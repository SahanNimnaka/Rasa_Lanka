<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecipeIngredientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'ingredient_id' => $this->ingredient_id,
            'ingredient' => new IngredientResource($this->whenLoaded('ingredient')),
            'source_line_id' => $this->source_line_id,
            'source_order' => $this->source_order,
            'source_ingredient_name' => $this->source_ingredient_name,
            'source_ingredient_category' => $this->source_ingredient_category,
            'source_is_main_ingredient' => $this->source_is_main_ingredient,
            'original_quantity_text' => $this->original_quantity_text,
            'original_unit_text' => $this->original_unit_text,
            'quantity_kind' => $this->quantity_kind,
            'quantity_value' => $this->quantity_value,
            'quantity_upper_bound' => $this->quantity_upper_bound,
            'parsed_unit' => $this->whenLoaded('parsedUnit', fn () => $this->parsedUnit ? ['id' => $this->parsedUnit->id, 'code' => $this->parsedUnit->code] : null),
            'preparation_note' => $this->preparation_note,
            'source_required_label' => $this->source_required_label,
            'source_notes' => $this->source_notes,
        ];
    }
}
