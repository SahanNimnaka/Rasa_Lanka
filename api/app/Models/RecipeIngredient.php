<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'recipe_id',
    'ingredient_id',
    'source_line_id',
    'source_order',
    'source_ingredient_name',
    'source_ingredient_category',
    'source_is_main_ingredient',
    'original_quantity_text',
    'original_unit_text',
    'quantity_kind',
    'quantity_value',
    'quantity_upper_bound',
    'parsed_unit_id',
    'preparation_note',
    'source_required_label',
    'source_notes',
])]
class RecipeIngredient extends Model
{
    protected function casts(): array
    {
        return [
            'source_is_main_ingredient' => 'boolean',
            'quantity_value' => 'decimal:4',
            'quantity_upper_bound' => 'decimal:4',
        ];
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }

    public function ingredient(): BelongsTo
    {
        return $this->belongsTo(Ingredient::class);
    }

    public function parsedUnit(): BelongsTo
    {
        return $this->belongsTo(MeasurementUnit::class, 'parsed_unit_id');
    }
}
