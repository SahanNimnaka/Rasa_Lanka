# RasaLanka 2.0 — Phase 2, Milestone 3: Public Recipe Media API and Customer Video Playback

**Repository:** `D:\Rasa_Lanka`  
**Branch:** `main` at `525889d`  
**Date:** 2026-12-11  
**Status:** Complete — awaiting owner approval before Milestone 4  
**Owner decisions D-03:** Public recipe media exposure APPROVED

---

## 1. Summary

Made published recipe media accessible to customers through a new public API endpoint and implemented customer-side video playback. Previously, `GET /api/v1/recipes/{recipe}/media` required the `media.view` admin permission, so customers could not access any recipe media. The `RecipeMediaPanel` was a stub showing "Video not available yet."

Now:
- Public `GET /api/v1/recipes/{recipe}/media` returns published/ready media for any published recipe (no admin permission required)
- `GET /api/v1/recipes/{recipe}` includes media in its response (`RecipeDetailResource`)
- `RecipeMediaPanel` renders video elements for video media and image fallbacks
- Recipe detail screen passes media to the panel

No live media files exist yet — media must be uploaded via the admin API first.

---

## 2. Backend Changes

### `api/routes/api.php`

Added public media route in the catalog group:

```php
Route::get('/recipes/{recipe}/media', [RecipeMediaController::class, 'publicIndex']);
```

This is separate from the existing admin route at line 78 which requires `permission:media.view`. Route order ensures both coexist — the public route matches first for unauthenticated requests.

### `api/app/Http/Controllers/Api/V1/RecipeMediaController.php`

Added `publicIndex(Recipe $recipe)` method:

```php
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
```

Authorization uses `RecipePolicy::view`, which returns `true` for published, non-archived recipes (public) and `false` unless the user is an admin. Unpublished/archived recipes return 403 to public customers.

Only media with `status = 'ready'` is returned — excludes pending, failed, unpublished, and deleted media.

### `api/app/Http/Resources/Catalog/RecipeDetailResource.php`

Added `media` field:

```php
use App\Http\Resources\RecipeMediaResource;

// In toArray():
'media' => RecipeMediaResource::collection($this->whenLoaded('media')),
```

`RecipeController@show` already eager-loads media via `$recipe->load(['category', 'sources', 'ingredients.parsedUnit', 'ingredients.ingredient', 'instructions', 'media', 'validationReviews'])`.

### `RecipeMediaResource` — no changes needed

Existing `App\Http\Resources\RecipeMediaResource` already exposes all fields needed by customers: `id`, `media_type`, `storage_key`, `external_url`, `title`, `description`, `alt_text`, `duration_seconds`, `sort_order`, `status`, `published_at`. No sensitive data is exposed.

---

## 3. Frontend Changes

### `apps/customer/src/types/apiRecipes.ts`

Added `RecipeMediaDto` interface mirroring `RecipeMediaResource` fields, and added `media: RecipeMediaDto[]` to `RecipeDetailDto`.

### `apps/customer/src/services/mappers/recipeMappers.ts`

Added:
- `RecipeMediaViewModel` interface (id, mediaType, storageKey, externalUrl, title, description, altText, durationSeconds, sortOrder, status)
- `mapRecipeMedia()` function
- `media: RecipeMediaViewModel[]` to `RecipeDetailViewModel`
- Media mapping in `mapRecipeDetail()` (sorted by sortOrder)

### `apps/customer/src/components/recipes/RecipeMediaPanel.tsx`

Replaced stub with functional component that:
- Accepts `media: RecipeMediaViewModel[]` prop
- Shows "Video not available yet" card when no media exists
- Renders `<video>` elements with `<source>` for video-type media
- Shows image fallback card when only image media exists
- Constructs storage URLs as `${BACKEND_URL}/storage/{storageKey}` or uses `external_url` directly

### `apps/customer/src/pages/recipes/RecipeDetailsScreen.tsx`

Updated `RecipeMediaPanel` invocation to pass `recipe.media`:

```tsx
{activeTab === 'video' && <RecipeMediaPanel recipeName={recipe.name} media={recipe.media} />}
```

---

## 4. Endpoints

### GET `/api/v1/recipes/{recipe}/media` (public)

**Access:** Public — requires recipe to be published and non-archived (enforced by `RecipePolicy::view`)

**Query params:** None

**Response:** Collection of `RecipeMediaResource` items:

```json
[
  {
    "id": 1,
    "media_type": "video",
    "storage_key": "recipe_media/42/abc123.mp4",
    "external_url": null,
    "provider_reference": null,
    "mime_type": "video/mp4",
    "byte_size": 10485760,
    "duration_seconds": 180,
    "title": "Dhal curry cooking demonstration",
    "description": null,
    "alt_text": "Step-by-step dhal curry preparation",
    "sort_order": 1,
    "status": "ready",
    "published_at": "2026-12-11T09:00:00Z"
  }
]
```

**Errors:**
- 403: Recipe is unpublished or archived
- 404: Recipe not found

### GET `/api/v1/recipes/{recipe}` (public, already existed)

Now includes `media` array in the `RecipeDetailResource` response.

---

## 5. Media URL Construction

| Source | URL Construction |
|--------|-----------------|
| `storage_key` (public disk file) | `{BACKEND_URL}/storage/{storage_key}` |
| `external_url` (external video host) | Used directly |
| Neither | Media item not rendered |

Example: `storage_key = "recipe_media/42/abc123.mp4"` → `https://api.rasalanka.test/storage/recipe_media/42/abc123.mp4`

---

## 6. Development Checks

| Check | Command | Result |
|-------|---------|--------|
| PHP syntax (3 modified PHP files) | `php -l <file>` | PASS — no syntax errors |
| PHPUnit (full suite) | `vendor/bin/phpunit` | 249/250 PASS, 1 pre-existing failure (see below) |
| Laravel Pint | `vendor/bin/pint --test` | PASS |
| Composer validate | `composer validate --no-check-publish` | valid |
| TypeScript | `tsc --noEmit` | PASS |

### Pre-existing Test Issue

`DatabaseMigrationRollbackTest::test_empty_step_two_schema_rolls_back_without_removing_m1_authentication` fails because the test is calibrated for 13 migration batches with `--step 8`. The `pantry_entries` migration added in Milestone 2 created a 14th batch, shifting the rollback window. This is unrelated to Milestone 3 changes and was documented in Milestone 2.

---

## 7. Remaining Limitations

1. **No media uploaded yet:** No `recipe_media` rows exist in the database. Media must be uploaded via the admin API (`POST /api/v1/recipes/{recipe}/media` with `media.upload` permission) before customers can see videos.
2. **No HLS/DASH streaming:** Media is served as direct file links or external URLs. No adaptive bitrate streaming.
3. **No video player controls customization:** Uses native HTML5 `<video>` with default browser controls.
4. **No media pagination on detail endpoint:** Media is included inline in `GET /recipes/{recipe}` without pagination. API_DESIGN.md mentions a separate `GET /recipes/{recipe}/videos` endpoint for large volumes — deferred.
5. **No captions/subtitles support:** `<track>` element is rendered only if `alt_text` is present, but no actual caption files are associated with media.

---

## 8. Restrictions Confirmation

- AI model: Not touched
- Comprehensive testing: Not performed (deferred per objective)
- Uncommitted changes under `apps/customer/`: Preserved (16 files untouched)
- Untracked files: Preserved (`package-lock.json`, `CookingFlowContext.test.tsx`)
- No destructive database operations or migrations executed
- No unnecessary packages installed
- No unrelated frontend functionality modified
- No commit or push performed
- No branch switches or Git history changes

---

**STOP — waiting for owner approval before Milestone 4 (Customer Profile Update API).**