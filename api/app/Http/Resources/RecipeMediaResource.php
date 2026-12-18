<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecipeMediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'media_type' => $this->media_type,
            'storage_key' => $this->storage_key,
            // Admin preview URL unless the media is public (RecipeMedia::fileUrl).
            'url' => $this->storage_key ? $this->resource->fileUrl() : $this->external_url,
            'external_url' => $this->external_url,
            'provider_reference' => $this->provider_reference,
            'mime_type' => $this->mime_type,
            'byte_size' => $this->byte_size,
            'duration_seconds' => $this->duration_seconds,
            'title' => $this->title,
            'description' => $this->description,
            'alt_text' => $this->alt_text,
            'sort_order' => $this->sort_order,
            'status' => $this->status,
            'published_at' => $this->published_at,
        ];
    }
}
