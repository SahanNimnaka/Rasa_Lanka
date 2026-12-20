<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Nutrition of one ingredient (per 100 g) or one recipe (per serving). */
#[Fillable([
    'energy_kcal', 'protein_g', 'fat_g', 'saturated_fat_g', 'carbohydrate_g', 'fibre_g', 'sodium_mg',
    'potassium_mg', 'calcium_mg', 'iron_mg', 'vitamin_c_mg', 'vitamin_a_ug',
    'food_name', 'source', 'confidence', 'salt_not_counted', 'notes',
])]
class NutritionFact extends Model
{
    public const NUTRIENTS = [
        'energy_kcal', 'protein_g', 'fat_g', 'saturated_fat_g', 'carbohydrate_g', 'fibre_g', 'sodium_mg',
        'potassium_mg', 'calcium_mg', 'iron_mg', 'vitamin_c_mg', 'vitamin_a_ug',
    ];

    protected function casts(): array
    {
        return [
            ...array_fill_keys(self::NUTRIENTS, 'float'),
            'salt_not_counted' => 'boolean',
        ];
    }

    public function ingredient(): BelongsTo
    {
        return $this->belongsTo(Ingredient::class);
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }
}
