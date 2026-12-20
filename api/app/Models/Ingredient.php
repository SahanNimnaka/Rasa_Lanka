<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

#[Fillable(['canonical_name', 'normalized_name', 'description', 'status'])]
class Ingredient extends Model
{
    /** Values per 100 g. */
    public function nutrition(): HasOne
    {
        return $this->hasOne(NutritionFact::class);
    }

    public function recipeIngredients(): HasMany
    {
        return $this->hasMany(RecipeIngredient::class);
    }

    /**
     * Duplicate-detection key: case-folded with collapsed whitespace. The
     * canonical name keeps the submitted wording.
     */
    public static function normalizeName(string $name): string
    {
        return mb_strtolower(Str::squish($name));
    }
}
