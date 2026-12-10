<?php

namespace App\Http\Resources\Catalog;

use App\Models\RecipeInstruction;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin RecipeInstruction
 */
class RecipeInstructionStepResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'step' => $this->source_order,
            'text' => $this->display_text ?? $this->source_text,
        ];
    }
}
