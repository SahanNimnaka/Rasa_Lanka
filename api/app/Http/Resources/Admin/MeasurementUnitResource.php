<?php

namespace App\Http\Resources\Admin;

use App\Models\MeasurementUnit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin MeasurementUnit
 */
class MeasurementUnitResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'label' => $this->label,
            'symbol' => $this->symbol,
            'dimension' => $this->dimension,
        ];
    }
}
