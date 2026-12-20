<?php

namespace App\Http\Resources;

use App\Http\Resources\Catalog\NutritionResource;
use App\Support\CatalogImages;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class IngredientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'canonical_name' => $this->canonical_name,
            'normalized_name' => $this->normalized_name,
            'description' => $this->description,
            'status' => $this->status,
            'image_url' => CatalogImages::url('ingredient', $this->id),
            // Only GET /ingredients/{id} loads it.
            'nutrition' => $this->whenLoaded('nutrition', fn ($fact) => new NutritionResource($fact)),
        ];
    }
}
