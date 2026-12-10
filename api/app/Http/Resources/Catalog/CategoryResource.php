<?php

namespace App\Http\Resources\Catalog;

use App\Models\RecipeCategory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin RecipeCategory
 */
class CategoryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'display_order' => $this->sort_order,
            'recipes_count' => $this->whenCounted('recipes'),
        ];
    }
}
