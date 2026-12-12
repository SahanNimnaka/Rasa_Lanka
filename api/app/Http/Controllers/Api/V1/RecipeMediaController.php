<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Recipe\StoreRecipeMediaRequest;
use App\Http\Requests\Recipe\UpdateRecipeMediaRequest;
use App\Http\Resources\RecipeMediaResource;
use App\Models\AdminActivityLog;
use App\Models\Recipe;
use App\Models\RecipeMedia;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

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

    public function publicIndex(Recipe $recipe)
    {
        $this->authorize('view', $recipe);

        $media = $recipe->media()
            ->where('status', 'ready')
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
            $extension = $file->getClientOriginalExtension();
            $uniqueName = 'recipe_media/'.$recipe->id.'/'.Str::uuid().'.'.$extension;

            $path = Storage::disk('public')->putFileAs(
                dirname($uniqueName),
                $file,
                basename($uniqueName),
                'public'
            );

            $storageKey = $path;
            $mimeType = $file->getMimeType();
            $byteSize = $file->getSize();
        }

        if ($mediaType === 'video') {
            $externalUrl = $validated['external_url'] ?? null;
            $providerReference = $validated['provider_reference'] ?? null;
        }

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

        // Remove the row: clearing storage_key alone would break the database
        // rule that every media row points at a file, a URL or a provider id.
        $media->delete();

        if ($storageKey) {
            Storage::disk('public')->delete($storageKey);
        }

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'recipe.media.delete',
            'target_type' => 'recipe_media',
            'target_id' => (string) $media->id,
            'context' => ['recipe_id' => $recipe->id, 'storage_key' => $storageKey],
        ]);

        return response()->noContent();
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
