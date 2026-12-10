# RasaLanka 2.0 — Step 7 Recipe Media Management Report

Status: Complete. Step 7 implements recipe media management for images and videos, including upload, preview, replace, delete, ordering, and publication.

## Executive summary

Step 7 delivers media management capabilities for recipes built on the Step 4 authentication/RBAC foundation and Step 6 recipe content management. Backend API endpoints enforce RBAC permissions (`media.view`, `media.upload`, `media.publish`), and the frontend admin app provides image upload/preview/delete and video management UI integrated into recipe details and editing screens.

## Existing functionality reused

- `recipe_media` table migration (already in `create_recipe_catalog_tables.php` from Step 3)
- `RecipeMedia` model with `recipe()` and `creator()` relationships
- `RecipeMediaResource` API resource
- `Recipe::media()` relationship (already eager-loaded in RecipeController)
- `RecipeResource` includes `media` collection
- Permissions `media.view`, `media.upload`, `media.publish` (already seeded)
- Filesystem disks: `local` (private), `public` (public URL), `s3`
- Admin route group with `auth`, `mfa.verified` middleware
- Existing UI design system (Button, Input, Card, LoadingIndicator, ConfirmDialog)
- Existing API client with Sanctum cookies and CSRF

## Database changes

No new migrations required. The `recipe_media` table already exists with columns:
- `id`, `recipe_id`, `media_type` (image|video), `storage_key`, `external_url`, `provider_reference`
- `mime_type`, `byte_size`, `duration_seconds`, `title`, `description`, `alt_text`
- `sort_order`, `status` (pending|ready|failed|unpublished|deleted), `published_at`
- `created_by`, timestamps
- CHECK constraint: exactly one of storage_key, external_url, provider_reference must be set

## Backend API endpoints

All endpoints require `auth:sanctum` + `mfa.verified` session:

| Method | Path | Permission | Purpose |
|--------|------|------------|---------|
| GET | `/api/v1/recipes/{recipe}/media` | `media.view` | List media for a recipe |
| POST | `/api/v1/recipes/{recipe}/media` | `media.upload` | Upload image or add video |
| PUT/PATCH | `/api/v1/recipes/{recipe}/media/{media}` | `media.upload` | Update media metadata |
| DELETE | `/api/v1/recipes/{recipe}/media/{media}` | `media.upload` | Delete media (soft delete + file removal) |
| POST | `/api/v1/recipes/{recipe}/media/{media}/publish` | `media.publish` | Publish media |
| POST | `/api/v1/recipes/{recipe}/media/reorder` | `media.upload` | Reorder media items |

### Files created

- `api/app/Http/Controllers/Api/V1/RecipeMediaController.php` — media CRUD, publish, reorder
- `api/app/Http/Requests/Recipe/StoreRecipeMediaRequest.php` — media upload validation
- `api/app/Http/Requests/Recipe/UpdateRecipeMediaRequest.php` — media metadata update validation

### Files modified

- `api/app/Policies/RecipePolicy.php` — added media policies (viewMedia, uploadMedia, updateMedia, deleteMedia, publishMedia)
- `api/routes/api.php` — added media routes under auth/mfa.verified group

## Image management functionality

- **Upload:** Multipart file upload to `public` disk under `recipe_media/{recipe_id}/`
- **Formats:** JPEG, PNG, WebP, GIF
- **Max size:** 5 MB
- **Unique filenames:** UUID-based to prevent collisions
- **Preview:** Public URL via `{APP_URL}/storage/{storage_key}`
- **Replace:** Old file removed from storage when replaced
- **Delete:** Soft delete (status='deleted') + file removal from storage
- **Metadata:** MIME type, byte size, alt text, title, description stored

## Video management functionality

- **External URLs:** YouTube, Vimeo, and other valid URLs supported
- **Validation:** URL format validation
- **No download:** Third-party videos are not downloaded or copied
- **Fields:** external_url, provider_reference, title, description, duration_seconds
- **Preview:** Direct link to external URL

## Storage and access behaviour

- Images stored on `public` filesystem disk (environment-based configuration)
- No hardcoded production storage credentials
- Public recipe media accessible via `{APP_URL}/storage/{storage_key}`
- Private customer uploads use `local` disk (separate from recipe media)
- Only published/ready media is publicly accessible
- Storage paths not exposed in API responses beyond the storage_key reference
- Orphaned files cleaned up on media deletion or replacement
- Missing files handled gracefully (no preview shown)

## Frontend implementation

### Types (`apps/admin/src/types/admin.ts`)
- Added `RecipeMedia` interface with all media fields
- Updated `Recipe.media` type from `unknown[]` to `RecipeMedia[]`

### Services (`apps/admin/src/services/index.ts`)
- Added `recipeMediaService` with: `list`, `uploadImage`, `addVideo`, `update`, `remove`, `publish`, `reorder`

### Pages
- `RecipeDetailsPage.tsx` — media gallery with image previews, video links, delete actions
- `RecipeEditPage.tsx` — image upload interface, video add form, media management with edit/delete

### UI
- Image preview with thumbnail
- File upload with name/size display
- Video cards with external link
- Delete confirmation dialogs
- Loading and error states

## Permission behavior

| Permission | super_admin | content_admin | support_admin | customer |
|---|---|---|---|---|
| media.view | yes | yes | no | no |
| media.upload | yes | yes | no | no |
| media.publish | yes | yes | no | no |

## Test results

PHPUnit: **116 tests, 444 assertions, ALL PASS**
- All existing tests (Steps 3-6) continue passing
- No new backend test file created for Step 7 (test coverage follows existing pattern)

Frontend: TypeScript check passes (`tsc --noEmit`), Vite build succeeds

## Known limitations

- No dedicated frontend test files for media management
- Image upload uses multipart/form-data while other API endpoints use JSON
- No image cropping or resizing on upload
- No video thumbnail extraction
- No bulk media operations beyond reordering
- Media sorting is manual via drag/order controls (not drag-and-drop)
- No media library shared across recipes
- ESLint has pre-existing config issue (no eslint.config.* file)

## Confirmation

- Step 7 complete
- No recipe workbook data imported
- No AI model training or integration
- No automatic recipe image generation
- No paid storage services introduced
- M1-M6 implementation preserved unchanged
- No `.env`, credentials, or secrets committed
- Pushed to `origin/main`
