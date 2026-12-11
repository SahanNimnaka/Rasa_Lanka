<?php

namespace App\Http\Resources\Catalog;

use App\Support\CatalogImages;
use App\Support\DecimalString;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecipeSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->display_title ?? $this->source_title,
            'summary' => $this->display_description ?? $this->source_description,
            'category' => new CategoryResource($this->whenLoaded('category')),
            'image_url' => $this->relationLoaded('publicImages') && $this->publicImages->isNotEmpty()
                ? CatalogImages::publicUrl($this->publicImages->first()->storage_key)
                : null,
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
