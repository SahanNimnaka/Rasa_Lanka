<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecipeInstructionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'source_order' => $this->source_order,
            'source_text' => $this->source_text,
            'display_text' => $this->display_text,
        ];
    }
}
