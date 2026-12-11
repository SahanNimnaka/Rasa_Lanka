<?php

namespace App\Http\Resources\Customer;

use App\Http\Resources\Catalog\CategoryResource;
use App\Models\RecipeHistory;
use App\Support\CatalogImages;
use App\Support\DecimalString;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Recipe viewing history entry for a customer. Returns the recipe summary
 * alongside the timestamp when it was last viewed.
 *
 * @mixin RecipeHistory
 */
class RecipeHistoryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->recipe_id,
            'name' => $this->whenLoaded('recipe', fn () => $this->recipe->display_title ?? $this->recipe->source_title),
            'summary' => $this->whenLoaded('recipe', fn () => $this->recipe->display_description ?? $this->recipe->source_description),
            // whenLoaded() does not accept a nested 'recipe.category' path, so read the
            // category through the loaded recipe (controllers eager load recipe.category).
            'category' => $this->whenLoaded('recipe', fn () => $this->recipe->category === null
                ? null
                : new CategoryResource($this->recipe->category)),
            'image_url' => $this->whenLoaded('recipe', fn () => $this->recipe->relationLoaded('publicImages') && $this->recipe->publicImages->isNotEmpty()
                ? CatalogImages::publicUrl($this->recipe->publicImages->first()->storage_key)
                : null),
            'origin_label' => $this->whenLoaded('recipe', fn () => $this->recipe->origin_label),
            'servings_label' => $this->whenLoaded('recipe', fn () => $this->recipe->source_yield_text),
            'base_servings' => $this->whenLoaded('recipe', fn () => DecimalString::format($this->recipe->base_servings)),
            'yield_basis' => $this->whenLoaded('recipe', fn () => $this->recipe->yield_basis),
            'prep_minutes' => $this->whenLoaded('recipe', fn () => $this->recipe->preparation_minutes),
            'cook_minutes' => $this->whenLoaded('recipe', fn () => $this->recipe->cooking_minutes),
            'total_minutes' => $this->whenLoaded('recipe', fn () => $this->recipe->total_minutes),
            'published_at' => $this->whenLoaded('recipe', fn () => $this->recipe->published_at?->toISOString()),
            'viewed_at' => $this->viewed_at?->toISOString(),
        ];
    }
}
