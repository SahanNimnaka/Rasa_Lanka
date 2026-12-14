<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StoreIngredientImageRequest;
use App\Http\Responses\ApiResponse;
use App\Models\IngredientImage;
use App\Support\FileDeletionQueue;
use App\Support\MediaStorage;
use Illuminate\Http\JsonResponse;
use Throwable;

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

        $disk = MediaStorage::privateDisk();

        // The file first: if storage fails, no row is created (503, retryable).
        $stored = MediaStorage::putFile($disk, 'ingredient_images/'.$user->id, $file);

        try {
            $image = IngredientImage::create([
                'user_id' => $user->id,
                'storage_key' => $stored,
                'original_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'file_size' => $file->getSize(),
                'expires_at' => now()->addHours(self::RETENTION_HOURS),
            ]);
        } catch (Throwable $e) {
            // No row will ever point at the file, so remove it (recorded for
            // retry if storage fails too).
            FileDeletionQueue::discard(MediaStorage::privateDiskName(), $stored, 'ingredient_image.upload_failed');

            throw $e;
        }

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

        // The file first: if storage fails, the row stays (503) and the
        // customer or the hourly prune can retry. A missing file counts as deleted.
        MediaStorage::deleteOrFail(MediaStorage::privateDisk(), $image->storage_key);
        $image->delete();

        return ApiResponse::item(null);
    }
}
