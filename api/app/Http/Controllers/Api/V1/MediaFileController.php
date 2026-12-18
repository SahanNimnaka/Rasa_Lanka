<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\RecipeMedia;
use App\Support\MediaStorage;
use Symfony\Component\HttpFoundation\Response;

/**
 * Serves uploaded photos from the media disk (local or object storage) to
 * anyone. Only the photo folders are reachable, and a recipe photo only while
 * it is public (RecipeMedia::scopePubliclyVisible); admins preview the rest
 * through RecipeMediaController::file.
 */
class MediaFileController extends Controller
{
    /**
     * Recipe photos can be unpublished, so shared caches keep them briefly.
     * Catalogue photos have no published state and change only by upload.
     */
    private const CACHE_CONTROL = [
        'recipe_media/' => 'public, max-age=300, s-maxage=300',
        'catalog-images/' => 'public, max-age=86400',
    ];

    public function show(string $path): Response
    {
        $path = ltrim($path, '/');
        $prefix = collect(array_keys(self::CACHE_CONTROL))->first(fn ($prefix) => str_starts_with($path, $prefix));

        if ($prefix === null || str_contains($path, '..')) {
            abort(404);
        }

        // Unpublished, pending, deleted or draft-recipe media is not public,
        // whoever knows the URL. Checked before any storage call.
        if ($prefix === 'recipe_media/' && ! RecipeMedia::query()->publiclyVisible()->where('storage_key', $path)->exists()) {
            abort(404);
        }

        // The route runs without the session middleware, so this cacheable
        // response never carries a cookie.
        return MediaStorage::serve(MediaStorage::disk(), $path, self::CACHE_CONTROL[$prefix]);
    }
}
