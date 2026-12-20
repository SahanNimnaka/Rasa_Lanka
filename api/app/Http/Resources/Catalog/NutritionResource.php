<?php

namespace App\Http\Resources\Catalog;

use App\Models\NutritionFact;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NutritionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'basis' => $this->recipe_id !== null ? 'per_serving' : 'per_100g',
            ...$this->resource->only(NutritionFact::NUTRIENTS),
            'food_name' => $this->food_name,
            'source' => $this->source,
            'confidence' => $this->confidence,
            'salt_not_counted' => (bool) $this->salt_not_counted,
        ];
    }
}
