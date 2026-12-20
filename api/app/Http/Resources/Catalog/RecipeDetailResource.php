<?php

namespace App\Http\Resources\Catalog;

use App\Http\Resources\RecipeMediaResource;
use Illuminate\Http\Request;

class RecipeDetailResource extends RecipeSummaryResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'time_text' => [
                'preparation' => $this->source_preparation_time_text,
                'cooking' => $this->source_cooking_time_text,
                'total' => $this->source_total_time_text,
            ],
            'nutrition' => $this->relationLoaded('nutrition') && $this->nutrition !== null
                ? new NutritionResource($this->nutrition)
                : null,
            'ingredients' => RecipeIngredientLineResource::collection($this->whenLoaded('ingredients')),
            'instructions' => RecipeInstructionStepResource::collection($this->whenLoaded('instructions')),
            'images' => $this->whenLoaded('publicImages', fn () => $this->publicImages->map(fn ($media) => [
                'id' => $media->id,
                'url' => $media->fileUrl(),
                'alt_text' => $media->alt_text,
                'title' => $media->title,
            ])->values()),
            'sources' => RecipeSourceReferenceResource::collection($this->whenLoaded('sources')),
            'media' => RecipeMediaResource::collection($this->whenLoaded('media')),
        ];
    }
}
