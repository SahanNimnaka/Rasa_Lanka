<?php

namespace App\Http\Resources\Admin;

use App\Models\RecipeSource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin RecipeSource
 */
class AdminRecipeSourceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'recipe_id' => $this->recipe_id,
            'source_id' => $this->source_id,
            'source_title' => $this->source_title,
            'source_url' => $this->source_url,
            'source_workbook' => $this->source_workbook,
            'source_sheet' => $this->source_sheet,
            'source_row' => $this->source_row,
            'source_reference' => $this->source_reference,
            'rights_status' => $this->rights_status,
            'verified_at' => $this->verified_at?->toISOString(),
            'evidence_notes' => $this->evidence_notes,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
