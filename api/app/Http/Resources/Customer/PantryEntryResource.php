<?php

namespace App\Http\Resources\Customer;

use App\Models\PantryEntry;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Customer pantry entry. Returns the pantry entry alongside the canonical
 * ingredient it references.
 *
 * @mixin PantryEntry
 */
class PantryEntryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var PantryEntry $this */
        return [
            'id' => $this->id,
            'ingredient_id' => $this->ingredient_id,
            'ingredient' => $this->whenLoaded('ingredient', fn () => [
                'id' => $this->ingredient->id,
                'name' => $this->ingredient->canonical_name,
                'canonical_name' => $this->ingredient->canonical_name,
                'normalized_name' => $this->ingredient->normalized_name,
            ]),
            'quantity' => $this->quantity,
            'unit' => $this->unit,
            'added_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
