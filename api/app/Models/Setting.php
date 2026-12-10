<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['key', 'value', 'is_sensitive', 'updated_by'])]
#[Hidden(['is_sensitive'])]
class Setting extends Model
{
    public $incrementing = true;

    protected $casts = [
        'is_sensitive' => 'boolean',
    ];

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Get a setting value by key, or null if not found.
     */
    public static function getValue(string $key): ?string
    {
        $setting = self::query()->where('key', $key)->first();

        return $setting?->value;
    }

    /**
     * Get all non-sensitive settings as a key-value array.
     *
     * @return array<string, string>
     */
    public static function allNonSensitive(): array
    {
        return self::query()
            ->where('is_sensitive', false)
            ->pluck('value', 'key')
            ->all();
    }
}
