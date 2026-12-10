<?php

namespace App\Http\Resources\Admin;

use App\Models\Ingredient;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Ingredient
 */
class IngredientResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'canonical_name' => $this->canonical_name,
            'normalized_name' => $this->normalized_name,
            'description' => $this->description,
            'status' => $this->status,
            'recipe_lines_count' => $this->whenCounted('recipeIngredients'),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
