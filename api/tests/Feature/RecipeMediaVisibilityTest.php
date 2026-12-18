<?php

namespace Tests\Feature;

use App\Models\Recipe;
use App\Models\RecipeMedia;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * A recipe photo is public only while it is ready and published on a
 * published, non-archived recipe, whoever knows its URL. Admins see the rest
 * through an authenticated preview that is never cached.
 */
class RecipeMediaVisibilityTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    private function asAdmin(string $role = 'super_admin'): static
    {
        return $this->actingAs(User::factory()->create(['role' => $role]))->withSession(['mfa_verified' => true]);
    }

    /** @param  array<string, mixed>  $attributes */
    private function mediaOn(Recipe $recipe, array $attributes = []): RecipeMedia
    {
        $key = "recipe_media/{$recipe->id}/".uniqid().'.png';
        Storage::disk('public')->put($key, base64_decode(self::PNG));

        return $recipe->media()->create([
            'media_type' => 'image', 'storage_key' => $key, 'status' => 'ready',
            'published_at' => now(), 'sort_order' => 0, ...$attributes,
        ]);
    }

    /** @return array<string, array{string, array<string, mixed>, array<string, mixed>}> */
    public static function hiddenMedia(): array
    {
        return [
            'draft recipe' => ['draft', [], []],
            'archived recipe' => ['published', ['publication_status' => 'archived', 'archived_at' => now()], []],
            'published but archived_at set' => ['published', ['archived_at' => now()], []],
            'unpublished media' => ['published', [], ['status' => 'unpublished', 'published_at' => null]],
            'pending media' => ['published', [], ['status' => 'pending', 'published_at' => null]],
            'failed media' => ['published', [], ['status' => 'failed']],
            'deleted media (file kept)' => ['published', [], ['status' => 'deleted']],
            'ready but never published' => ['published', [], ['published_at' => null]],
        ];
    }

    /**
     * @param  array<string, mixed>  $recipeChanges
     * @param  array<string, mixed>  $mediaAttributes
     */
    #[DataProvider('hiddenMedia')]
    public function test_media_that_is_not_public_is_not_served_to_anyone_who_knows_the_url(string $recipeState, array $recipeChanges, array $mediaAttributes): void
    {
        $recipe = $recipeState === 'draft' ? $this->makeRecipe() : $this->makePublishedRecipe();
        $media = $this->mediaOn($recipe, $mediaAttributes);
        $recipe->update($recipeChanges);

        $response = $this->get('/api/v1/media/'.$media->storage_key)->assertNotFound();
        $this->assertStringNotContainsString('public', (string) $response->headers->get('Cache-Control'));
        // The admin preview still works.
        $this->asAdmin()->get("/api/v1/admin/recipes/{$recipe->id}/media/{$media->id}/file")->assertOk();
    }

    public function test_public_media_is_served_briefly_cacheable_and_stops_when_unpublished(): void
    {
        $recipe = $this->makePublishedRecipe();
        $media = $this->mediaOn($recipe);

        $response = $this->get('/api/v1/media/'.$media->storage_key)->assertOk();
        $this->assertSame('max-age=300, public, s-maxage=300', $response->headers->get('Cache-Control'));
        $response->assertHeader('Content-Security-Policy', "default-src 'none'; sandbox");

        $recipe->update(['publication_status' => 'draft']);
        $this->get('/api/v1/media/'.$media->storage_key)->assertNotFound();
    }

    public function test_a_file_with_no_media_row_is_not_served(): void
    {
        Storage::disk('public')->put('recipe_media/1/orphan.png', base64_decode(self::PNG));

        $this->get('/api/v1/media/recipe_media/1/orphan.png')->assertNotFound();
    }

    public function test_admin_preview_needs_an_admin_session_and_is_never_cached(): void
    {
        $recipe = $this->makeRecipe();
        $media = $this->mediaOn($recipe, ['status' => 'unpublished', 'published_at' => null]);
        $uri = "/api/v1/admin/recipes/{$recipe->id}/media/{$media->id}/file";

        $this->getJson($uri)->assertUnauthorized();
        $this->asSessionUser($this->customer())->getJson($uri)->assertForbidden();

        $response = $this->asAdmin('content_admin')->get($uri)->assertOk();
        $cacheControl = (string) $response->headers->get('Cache-Control');
        $this->assertStringContainsString('no-store', $cacheControl);
        $this->assertStringContainsString('private', $cacheControl);
        $this->assertStringNotContainsString('public', $cacheControl);
        $response->assertHeader('Content-Security-Policy', "default-src 'none'; sandbox");
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_admin_preview_only_serves_stored_media_of_that_recipe(): void
    {
        $recipe = $this->makeRecipe();
        $other = $this->makeRecipe(['source_title' => 'Other']);
        $media = $this->mediaOn($other);
        $video = $recipe->media()->create(['media_type' => 'video', 'external_url' => 'https://video.example.test/1', 'status' => 'ready', 'sort_order' => 0]);

        $this->asAdmin()->get("/api/v1/admin/recipes/{$recipe->id}/media/{$media->id}/file")->assertNotFound();
        $this->asAdmin()->get("/api/v1/admin/recipes/{$recipe->id}/media/{$video->id}/file")->assertNotFound();
    }

    public function test_media_urls_point_admins_at_the_preview_until_the_media_is_public(): void
    {
        $recipe = $this->makeRecipe();
        $media = $this->mediaOn($recipe);
        $preview = url("/api/v1/admin/recipes/{$recipe->id}/media/{$media->id}/file");

        $this->asAdmin()->getJson("/api/v1/recipes/{$recipe->id}/media")->assertOk()->assertJsonPath('data.0.url', $preview);
        $this->asAdmin()->getJson("/api/v1/admin/recipes/{$recipe->id}")->assertOk()->assertJsonPath('data.media.0.url', $preview);

        $recipe->update(['publication_status' => 'published', 'published_at' => now()]);
        $public = url('/api/v1/media/'.$media->storage_key);

        $this->asAdmin()->getJson("/api/v1/recipes/{$recipe->id}/media")->assertOk()->assertJsonPath('data.0.url', $public);
        $this->getJson("/api/v1/recipes/{$recipe->id}")->assertOk()
            ->assertJsonPath('data.media.0.url', $public)
            ->assertJsonPath('data.images.0.url', $public);
    }

    public function test_stored_file_name_follows_the_content_not_the_uploaded_name(): void
    {
        $recipe = $this->makePublishedRecipe();
        // A real file, so the type is read from the content (fakes use the name).
        $path = tempnam(sys_get_temp_dir(), 'png');
        file_put_contents($path, base64_decode(self::PNG));
        $upload = new UploadedFile($path, 'photo.jpg', null, null, true);

        $key = $this->asAdmin()->post("/api/v1/recipes/{$recipe->id}/media", ['media_type' => 'image', 'image' => $upload], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.storage_key');

        $this->assertStringEndsWith('.png', $key);
    }

    public function test_the_public_media_list_route_is_not_public(): void
    {
        $recipe = $this->makePublishedRecipe();
        $this->mediaOn($recipe, ['status' => 'unpublished', 'published_at' => null]);

        $this->getJson("/api/v1/recipes/{$recipe->id}/media")->assertUnauthorized();
    }
}
