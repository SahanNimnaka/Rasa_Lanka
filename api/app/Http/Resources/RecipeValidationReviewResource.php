<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecipeValidationReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'review_type' => $this->review_type,
            'status' => $this->status,
            'reviewer_id' => $this->reviewer_id,
            'reviewer_name' => $this->reviewer_name,
            'evidence_reference' => $this->evidence_reference,
            'notes' => $this->notes,
            'reviewed_at' => $this->reviewed_at,
        ];
    }
}
