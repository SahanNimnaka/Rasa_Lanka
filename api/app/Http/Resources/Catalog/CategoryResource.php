<?php

namespace App\Http\Resources\Catalog;

use App\Support\CatalogImages;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'sort_order' => $this->sort_order,
            'image_url' => CatalogImages::url('category', $this->id),
        ];
    }
}
