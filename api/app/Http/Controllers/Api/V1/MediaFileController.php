<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\MediaStorage;
use Symfony\Component\HttpFoundation\Response;

/**
 * Serves uploaded photos from the media disk (local or object storage). Only the photo folders are
 * reachable, so nothing else on the disk can be fetched.
 */
class MediaFileController extends Controller
{
    private const ALLOWED_PREFIXES = ['recipe_media/', 'catalog-images/'];

    public function show(string $path): Response
    {
        $path = ltrim($path, '/');
        $allowed = collect(self::ALLOWED_PREFIXES)->contains(fn ($prefix) => str_starts_with($path, $prefix));

        if (! $allowed || str_contains($path, '..') || ! MediaStorage::disk()->exists($path)) {
            abort(404);
        }

        return MediaStorage::disk()->response($path, null, [
            'Cache-Control' => 'public, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
