<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

#[Fillable(['user_id', 'storage_key', 'original_name', 'mime_type', 'file_size', 'expires_at'])]
class IngredientImage extends Model
{
    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'file_size' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at instanceof Carbon
            ? $this->expires_at->isPast()
            : Carbon::parse((string) $this->expires_at)->isPast();
    }

    public function storageUrl(?string $appUrl = null): string
    {
        $base = rtrim($appUrl ?? config('app.url', 'http://localhost'), '/');

        return $base.'/storage/'.$this->storage_key;
    }
}
