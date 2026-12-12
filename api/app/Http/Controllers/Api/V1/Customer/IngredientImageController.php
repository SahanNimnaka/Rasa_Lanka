<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StoreIngredientImageRequest;
use App\Http\Responses\ApiResponse;
use App\Models\IngredientImage;
use App\Support\MediaStorage;
use Illuminate\Http\JsonResponse;

/**
 * Customer ingredient image uploads. Images are stored temporarily (24-hour
 * expiry, removed by ingredient-images:prune) on the private media disk and are
 * owner-bound — only the uploading customer can reference or delete them. They
 * are never served by URL, so the response url is always null.
 */
class IngredientImageController extends Controller
{
    private const RETENTION_HOURS = 24;

    public function store(StoreIngredientImageRequest $request): JsonResponse
    {
        $file = $request->file('image');
        $user = $request->user();

        $stored = $file->store('ingredient_images/'.$user->id, ['disk' => config('filesystems.private_media_disk', 'local')]);

        $image = IngredientImage::create([
            'user_id' => $user->id,
            'storage_key' => $stored,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'expires_at' => now()->addHours(self::RETENTION_HOURS),
        ]);

        return ApiResponse::item([
            'id' => $image->id,
            'storage_key' => $image->storage_key,
            'url' => null,
            'original_name' => $image->original_name,
            'mime_type' => $image->mime_type,
            'file_size' => $image->file_size,
            'expires_at' => $image->expires_at?->toISOString(),
        ], 201);
    }

    public function destroy(IngredientImage $image): JsonResponse
    {
        if ($image->user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'forbidden', 'message' => 'Insufficient permissions.'],
                'meta' => ['api_version' => ApiResponse::API_VERSION],
            ], 403);
        }

        $storageKey = $image->storage_key;
        $image->delete();

        MediaStorage::privateDisk()->delete($storageKey);

        return ApiResponse::item(null);
    }
}
