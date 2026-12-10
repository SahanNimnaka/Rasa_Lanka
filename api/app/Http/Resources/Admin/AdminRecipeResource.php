<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\Catalog\CategoryResource;
use App\Models\Recipe;
use App\Support\DecimalString;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Full administrative recipe record: source and display wording, evidence
 * bases and workflow state, plus child records when loaded.
 *
 * @mixin Recipe
 */
class AdminRecipeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'source_recipe_id' => $this->source_recipe_id,
            'source_title' => $this->source_title,
            'display_title' => $this->display_title,
            'source_category_label' => $this->source_category_label,
            'category' => new CategoryResource($this->whenLoaded('category')),
            'origin_label' => $this->origin_label,
            'recipe_type_source' => $this->recipe_type_source,
            'cooking_variation_source' => $this->cooking_variation_source,
            'region_source' => $this->region_source,
            'source_description' => $this->source_description,
            'display_description' => $this->display_description,
            'source_yield_text' => $this->source_yield_text,
            'base_servings' => DecimalString::format($this->base_servings),
            'yield_basis' => $this->yield_basis,
            'source_preparation_time_text' => $this->source_preparation_time_text,
            'preparation_minutes' => $this->preparation_minutes,
            'preparation_time_basis' => $this->preparation_time_basis,
            'source_cooking_time_text' => $this->source_cooking_time_text,
            'cooking_minutes' => $this->cooking_minutes,
            'cooking_time_basis' => $this->cooking_time_basis,
            'source_total_time_text' => $this->source_total_time_text,
            'total_minutes' => $this->total_minutes,
            'total_time_basis' => $this->total_time_basis,
            'source_method_text' => $this->source_method_text,
            'validation_status' => $this->validation_status,
            'publication_status' => $this->publication_status,
            'published_at' => $this->published_at?->toISOString(),
            'archived_at' => $this->archived_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'ingredients_count' => $this->whenCounted('ingredients'),
            'instructions_count' => $this->whenCounted('instructions'),
            'sources_count' => $this->whenCounted('sources'),
            'ingredients' => AdminRecipeIngredientResource::collection($this->whenLoaded('ingredients')),
            'instructions' => AdminRecipeInstructionResource::collection($this->whenLoaded('instructions')),
            'sources' => AdminRecipeSourceResource::collection($this->whenLoaded('sources')),
        ];
    }
}
