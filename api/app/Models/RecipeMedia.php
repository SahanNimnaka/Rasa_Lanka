<?php

namespace App\Models;

use App\Support\CatalogImages;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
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

    /**
     * Media anyone may see: a stored file that is ready and published, on a
     * recipe that is published and not archived (RecipePolicy::view).
     */
    public function scopePubliclyVisible(Builder $query): void
    {
        $query->where('status', 'ready')
            ->whereNotNull('published_at')
            ->whereNotNull('storage_key')
            ->whereHas('recipe', fn (Builder $recipe) => $recipe->published());
    }

    public function isPubliclyVisible(): bool
    {
        $recipe = $this->recipe;

        return $this->storage_key !== null
            && $this->status === 'ready'
            && $this->published_at !== null
            && $recipe !== null
            && $recipe->publication_status === 'published'
            && $recipe->archived_at === null;
    }

    /**
     * Where the stored file can be fetched: the public media route when anyone
     * may see it, otherwise the admin-only preview route (session and
     * media.view permission required, never cached).
     */
    public function fileUrl(): ?string
    {
        if ($this->storage_key === null) {
            return null;
        }

        return $this->isPubliclyVisible()
            ? CatalogImages::publicUrl($this->storage_key)
            : url("/api/v1/admin/recipes/{$this->recipe_id}/media/{$this->id}/file");
    }
}
