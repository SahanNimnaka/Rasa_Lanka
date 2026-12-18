<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Recipe\StoreRecipeMediaRequest;
use App\Http\Requests\Recipe\UpdateRecipeMediaRequest;
use App\Http\Resources\RecipeMediaResource;
use App\Models\AdminActivityLog;
use App\Models\Recipe;
use App\Models\RecipeMedia;
use App\Support\FileDeletionQueue;
use App\Support\MediaStorage;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Throwable;

class RecipeMediaController extends Controller
{
    public function index(Recipe $recipe)
    {
        $this->authorize('viewMedia', $recipe);

        $media = $recipe->media()
            ->where('status', '!=', 'deleted')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return RecipeMediaResource::collection($media);
    }

    public function store(StoreRecipeMediaRequest $request, Recipe $recipe)
    {
        $this->authorize('uploadMedia', $recipe);

        $validated = $request->validated();
        $mediaType = $validated['media_type'];

        $storageKey = null;
        $externalUrl = null;
        $providerReference = null;
        $mimeType = null;
        $byteSize = null;

        if ($request->hasFile('image')) {
            $file = $request->file('image');
            $originalName = $file->getClientOriginalName();
            // Named by the detected content type, never the uploader's name,
            // so a file is always served as the image type it really is.
            $extension = strtolower($file->guessExtension() ?: 'jpg');
            $uniqueName = 'recipe_media/'.$recipe->id.'/'.Str::uuid().'.'.$extension;

            // The file first: if storage fails, no row is created (503, retryable).
            $path = MediaStorage::putFileAs(
                MediaStorage::disk(),
                dirname($uniqueName),
                $file,
                basename($uniqueName),
            );

            $storageKey = $path;
            $mimeType = $file->getMimeType();
            $byteSize = $file->getSize();
        }

        if ($mediaType === 'video') {
            $externalUrl = $validated['external_url'] ?? null;
            $providerReference = $validated['provider_reference'] ?? null;
        }

        try {
            $media = $recipe->media()->create([
                'media_type' => $mediaType,
                'storage_key' => $storageKey,
                'external_url' => $externalUrl,
                'provider_reference' => $providerReference,
                'mime_type' => $mimeType,
                'byte_size' => $byteSize,
                'title' => $validated['title'] ?? null,
                'description' => $validated['description'] ?? null,
                'alt_text' => $validated['alt_text'] ?? null,
                'sort_order' => $validated['sort_order'] ?? (($recipe->media()->max('sort_order') ?? 0) + 1),
                'status' => 'ready',
                'published_at' => now(),
                'created_by' => auth()->id(),
            ]);
        } catch (Throwable $e) {
            // No row will ever point at the uploaded file, so remove it
            // (recorded for retry if storage fails too).
            if ($storageKey !== null) {
                FileDeletionQueue::discard(MediaStorage::diskName(), $storageKey, 'recipe_media.upload_failed');
            }

            throw $e;
        }

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.media.create',
            'target_type' => 'recipe_media',
            'target_id' => (string) $media->id,
            'context' => [
                'recipe_id' => $recipe->id,
                'media_type' => $mediaType,
                'storage_key' => $storageKey,
            ],
        ]);

        return new RecipeMediaResource($media->load('creator'));
    }

    public function update(UpdateRecipeMediaRequest $request, Recipe $recipe, RecipeMedia $media)
    {
        $this->authorize('updateMedia', $recipe);

        if ($media->recipe_id !== $recipe->id) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'not_found', 'message' => 'Media not found for this recipe.'],
                'meta' => ['api_version' => 'v1'],
            ], 404);
        }

        $validated = $request->validated();
        $oldStorageKey = $media->storage_key;

        $media->update(array_filter([
            'title' => $validated['title'] ?? null,
            'description' => $validated['description'] ?? null,
            'alt_text' => $validated['alt_text'] ?? null,
            'sort_order' => $validated['sort_order'] ?? null,
            'status' => $validated['status'] ?? null,
        ]));

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.media.update',
            'target_type' => 'recipe_media',
            'target_id' => (string) $media->id,
            'context' => ['recipe_id' => $recipe->id, 'changed_fields' => array_keys($validated)],
        ]);

        return new RecipeMediaResource($media->fresh()->load('creator'));
    }

    public function destroy(Recipe $recipe, RecipeMedia $media)
    {
        $this->authorize('deleteMedia', $recipe);

        if ($media->recipe_id !== $recipe->id) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'not_found', 'message' => 'Media not found for this recipe.'],
                'meta' => ['api_version' => 'v1'],
            ], 404);
        }

        $storageKey = $media->storage_key;

        // The file first: if storage fails, the row stays (503) so the delete
        // can be retried. A file that is already gone counts as deleted.
        if ($storageKey) {
            MediaStorage::deleteOrFail(MediaStorage::disk(), $storageKey);
        }

        // Remove the row: clearing storage_key alone would break the database
        // rule that every media row points at a file, a URL or a provider id.
        $media->delete();

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.media.delete',
            'target_type' => 'recipe_media',
            'target_id' => (string) $media->id,
            'context' => ['recipe_id' => $recipe->id, 'storage_key' => $storageKey],
        ]);

        return response()->noContent();
    }

    /**
     * Admin preview of any stored media file, published or not. Requires the
     * admin session and media.view; never cached by browsers or CDNs.
     */
    public function file(Recipe $recipe, RecipeMedia $media)
    {
        $this->authorize('viewMedia', $recipe);

        if ($media->recipe_id !== $recipe->id || $media->storage_key === null) {
            abort(404);
        }

        return MediaStorage::serve(MediaStorage::disk(), $media->storage_key, 'private, no-store');
    }

    public function publish(Request $request, Recipe $recipe, RecipeMedia $media)
    {
        $this->authorize('publishMedia', $recipe);

        if ($media->recipe_id !== $recipe->id) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'not_found', 'message' => 'Media not found for this recipe.'],
                'meta' => ['api_version' => 'v1'],
            ], 404);
        }

        $media->update([
            'status' => 'ready',
            'published_at' => now(),
        ]);

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.media.publish',
            'target_type' => 'recipe_media',
            'target_id' => (string) $media->id,
            'context' => ['recipe_id' => $recipe->id],
        ]);

        return new RecipeMediaResource($media->fresh()->load('creator'));
    }

    public function reorder(Request $request, Recipe $recipe)
    {
        $this->authorize('updateMedia', $recipe);

        $request->validate([
            'media' => ['required', 'array'],
            'media.*.id' => ['required', 'integer', 'exists:recipe_media,id'],
            'media.*.sort_order' => ['required', 'integer', 'min:0'],
        ]);

        foreach ($request->input('media') as $item) {
            $mediaItem = RecipeMedia::where('id', $item['id'])
                ->where('recipe_id', $recipe->id)
                ->first();

            if ($mediaItem) {
                $mediaItem->update(['sort_order' => $item['sort_order']]);
            }
        }

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.media.reorder',
            'target_type' => 'recipe',
            'target_id' => (string) $recipe->id,
            'context' => ['media_count' => count($request->input('media'))],
        ]);

        return response()->json([
            'success' => true,
            'data' => ['message' => 'Media order updated.'],
            'meta' => ['api_version' => 'v1'],
        ]);
    }
}
