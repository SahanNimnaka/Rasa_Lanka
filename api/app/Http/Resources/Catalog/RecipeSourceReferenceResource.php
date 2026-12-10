<?php

namespace App\Http\Resources\Catalog;

use App\Models\RecipeSource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public attribution only. Workbook references, rights review state and
 * evidence notes remain admin-only.
 *
 * @mixin RecipeSource
 */
class RecipeSourceReferenceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->source_title,
            'url' => $this->source_url,
        ];
    }
}
