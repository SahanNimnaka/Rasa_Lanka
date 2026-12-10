<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['code', 'label', 'symbol', 'dimension'])]
class MeasurementUnit extends Model
{
    public function recipeIngredients(): HasMany
    {
        return $this->hasMany(RecipeIngredient::class, 'parsed_unit_id');
    }
}
