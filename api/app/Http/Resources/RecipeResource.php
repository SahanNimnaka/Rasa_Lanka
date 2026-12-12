<?php

namespace App\Http\Resources;

use App\Support\CatalogImages;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecipeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'source_recipe_id' => $this->source_recipe_id,
            'source_title' => $this->source_title,
            'display_title' => $this->display_title,
            'source_category_label' => $this->source_category_label,
            'category' => new RecipeCategoryResource($this->whenLoaded('category')),
            'origin_label' => $this->origin_label,
            'source_description' => $this->source_description,
            'display_description' => $this->display_description,
            'base_servings' => $this->base_servings,
            'yield_basis' => $this->yield_basis,
            'validation_status' => $this->validation_status,
            'publication_status' => $this->publication_status,
            'published_at' => $this->published_at,
            'archived_at' => $this->archived_at,
            'sources' => RecipeSourceResource::collection($this->whenLoaded('sources')),
            'ingredients' => RecipeIngredientResource::collection($this->whenLoaded('ingredients')),
            'instructions' => RecipeInstructionResource::collection($this->whenLoaded('instructions')),
            'media' => RecipeMediaResource::collection($this->whenLoaded('media')),
            'image_url' => $this->whenLoaded('media', function () {
                $cover = $this->media
                    ->filter(fn ($media) => $media->media_type === 'image' && $media->status === 'ready' && $media->storage_key)
                    ->sortBy([['sort_order', 'asc'], ['id', 'asc']])
                    ->first();

                return $cover ? CatalogImages::publicUrl($cover->storage_key) : null;
            }),
            'validation_reviews' => RecipeValidationReviewResource::collection($this->whenLoaded('validationReviews')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
