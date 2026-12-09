<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'recipe_id',
    'source_id',
    'source_title',
    'source_url',
    'source_workbook',
    'source_sheet',
    'source_row',
    'source_reference',
    'rights_status',
    'verified_at',
    'evidence_notes',
])]
class RecipeSource extends Model
{
    protected function casts(): array
    {
        return ['verified_at' => 'datetime'];
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }
}
