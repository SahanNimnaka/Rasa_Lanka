<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecipeSourceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'source_id' => $this->source_id,
            'source_title' => $this->source_title,
            'source_url' => $this->source_url,
            'source_workbook' => $this->source_workbook,
            'source_sheet' => $this->source_sheet,
            'source_row' => $this->source_row,
            'source_reference' => $this->source_reference,
            'rights_status' => $this->rights_status,
            'verified_at' => $this->verified_at,
            'evidence_notes' => $this->evidence_notes,
        ];
    }
}
