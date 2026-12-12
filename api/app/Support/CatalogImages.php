<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Photos for ingredients and recipe categories, kept as one file per item
 * on the public disk (catalog-images/{type}/{id}-{random}.{ext}). No
 * database column is needed, so no schema change is required.
 */
final class CatalogImages
{
    public const TYPES = ['ingredient', 'category'];

    /**
     * Per-application cache of the file listing, so a page of items lists the
     * folder once. Keyed by the app instance so tests never see stale data.
     *
     * @var \WeakMap<object, array<string, array<int, string>>>|null
     */
    private static ?\WeakMap $cache = null;

    public static function url(string $type, int $id): ?string
    {
        $path = self::pathFor($type, $id);

        return $path === null ? null : self::publicUrl($path);
    }

    public static function store(string $type, int $id, UploadedFile $file): string
    {
        self::delete($type, $id);
        $extension = strtolower($file->guessExtension() ?: $file->getClientOriginalExtension() ?: 'jpg');
        $path = Storage::disk('public')->putFileAs("catalog-images/{$type}", $file, $id.'-'.Str::lower(Str::random(8)).'.'.$extension);
        self::forget();

        return self::publicUrl($path);
    }

    public static function delete(string $type, int $id): void
    {
        $disk = Storage::disk('public');
        foreach ($disk->files("catalog-images/{$type}") as $file) {
            if (str_starts_with(basename($file), $id.'-')) {
                $disk->delete($file);
            }
        }
        self::forget();
    }

    /** URL that streams a file from the public disk through the API (no storage:link needed). */
    public static function publicUrl(string $path): string
    {
        return url('/api/v1/media/'.ltrim($path, '/'));
    }

    private static function forget(): void
    {
        if (self::$cache !== null) {
            unset(self::$cache[app()]);
        }
    }

    private static function pathFor(string $type, int $id): ?string
    {
        self::$cache ??= new \WeakMap;
        $index = self::$cache[app()] ?? [];

        if (! isset($index[$type])) {
            $index[$type] = [];
            foreach (Storage::disk('public')->files("catalog-images/{$type}") as $file) {
                $itemId = (int) strtok(basename($file), '-');
                $index[$type][$itemId] = $file;
            }
            self::$cache[app()] = $index;
        }

        return $index[$type][$id] ?? null;
    }
}
