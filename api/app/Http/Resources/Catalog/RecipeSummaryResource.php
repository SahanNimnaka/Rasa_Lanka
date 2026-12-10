<?php

namespace App\Http\Resources\Catalog;

use App\Models\Recipe;
use App\Support\DecimalString;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public recipe summary. Display wording is used when reviewed display text
 * exists; otherwise the preserved source wording is returned. Evidence bases
 * are exposed so clients can label estimated or unknown values honestly.
 *
 * @mixin Recipe
 */
class RecipeSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->display_title ?? $this->source_title,
            'summary' => $this->display_description ?? $this->source_description,
            'category' => new CategoryResource($this->whenLoaded('category')),
            'origin_label' => $this->origin_label,
            'servings_label' => $this->source_yield_text,
            'base_servings' => DecimalString::format($this->base_servings),
            'yield_basis' => $this->yield_basis,
            'prep_minutes' => $this->preparation_minutes,
            'cook_minutes' => $this->cooking_minutes,
            'total_minutes' => $this->total_minutes,
            'time_basis' => [
                'preparation' => $this->preparation_time_basis,
                'cooking' => $this->cooking_time_basis,
                'total' => $this->total_time_basis,
            ],
            'published_at' => $this->published_at?->toISOString(),
        ];
    }
}
