<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'source_recipe_id',
    'source_title',
    'display_title',
    'source_category_label',
    'category_id',
    'origin_label',
    'recipe_type_source',
    'cooking_variation_source',
    'region_source',
    'source_description',
    'display_description',
    'source_yield_text',
    'base_servings',
    'yield_basis',
    'source_preparation_time_text',
    'preparation_minutes',
    'preparation_time_basis',
    'source_cooking_time_text',
    'cooking_minutes',
    'cooking_time_basis',
    'source_total_time_text',
    'total_minutes',
    'total_time_basis',
    'source_method_text',
    'validation_status',
    'publication_status',
    'published_at',
    'archived_at',
])]
class Recipe extends Model
{
    protected function casts(): array
    {
        return [
            'base_servings' => 'decimal:3',
            'published_at' => 'datetime',
            'archived_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(RecipeCategory::class, 'category_id');
    }

    public function sources(): HasMany
    {
        return $this->hasMany(RecipeSource::class);
    }

    public function ingredients(): HasMany
    {
        return $this->hasMany(RecipeIngredient::class);
    }

    public function instructions(): HasMany
    {
        return $this->hasMany(RecipeInstruction::class)->orderBy('source_order');
    }

    /** Photos customers may see: uploaded, ready and published. */
    public function publicImages(): HasMany
    {
        return $this->hasMany(RecipeMedia::class)
            ->where('media_type', 'image')
            ->where('status', 'ready')
            ->whereNotNull('storage_key')
            ->whereNotNull('published_at')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->chaperone();
    }

    public function media(): HasMany
    {
        return $this->hasMany(RecipeMedia::class)->orderBy('sort_order')->chaperone();
    }

    /** Values per serving. */
    public function nutrition(): HasOne
    {
        return $this->hasOne(NutritionFact::class);
    }

    public function validationReviews(): HasMany
    {
        return $this->hasMany(RecipeValidationReview::class);
    }

    /**
     * Customer-visible recipes: published and not archived.
     */
    public function scopePublished(Builder $query): void
    {
        $query->where('publication_status', 'published')->whereNull('archived_at');
    }
}
