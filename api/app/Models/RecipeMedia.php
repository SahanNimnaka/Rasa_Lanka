<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'recipe_id',
    'media_type',
    'storage_key',
    'external_url',
    'provider_reference',
    'mime_type',
    'byte_size',
    'duration_seconds',
    'title',
    'description',
    'alt_text',
    'sort_order',
    'status',
    'published_at',
    'created_by',
])]
class RecipeMedia extends Model
{
    protected function casts(): array
    {
        return ['published_at' => 'datetime'];
    }

    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
