<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\RecipeCategory;
use App\Models\RecipeMedia;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * Admin-managed photos for ingredients, categories and recipes, and the
 * public route that serves them. Every file is written to a fake disk.
 */
class CatalogImagesTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    /** A real 1x1 PNG, so the image validation rule sees a genuine image. */
    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    private function png(string $name = 'photo.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode(self::PNG));
    }

    private function asAdmin(string $role = 'super_admin'): static
    {
        return $this->actingAs(User::factory()->create(['role' => $role]))->withSession(['mfa_verified' => true]);
    }

    private function mediaPath(string $url): string
    {
        return substr((string) parse_url($url, PHP_URL_PATH), strlen('/api/v1/media/'));
    }

    public function test_admin_can_upload_replace_and_remove_an_ingredient_photo(): void
    {
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Coconut', 'normalized_name' => 'coconut']);

        $first = $this->asAdmin()->post("/api/v1/admin/ingredients/{$ingredient->id}/image", ['image' => $this->png()], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.image_url');
        Storage::disk('public')->assertExists($this->mediaPath($first));

        $this->getJson("/api/v1/ingredients/{$ingredient->id}")->assertOk()->assertJsonPath('data.image_url', $first);

        $second = $this->asAdmin()->post("/api/v1/admin/ingredients/{$ingredient->id}/image", ['image' => $this->png('new.png')], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.image_url');
        $this->assertNotSame($first, $second);
        Storage::disk('public')->assertMissing($this->mediaPath($first));

        $this->get($second)->assertOk()->assertHeader('Content-Type', 'image/png');

        $this->asAdmin()->deleteJson("/api/v1/admin/ingredients/{$ingredient->id}/image")->assertOk();
        Storage::disk('public')->assertMissing($this->mediaPath($second));
        $this->getJson("/api/v1/ingredients/{$ingredient->id}")->assertJsonPath('data.image_url', null);
        $this->assertDatabaseHas('admin_activity_logs', ['action' => 'ingredient.image_upload', 'target_id' => (string) $ingredient->id]);
        $this->assertDatabaseHas('admin_activity_logs', ['action' => 'ingredient.image_remove', 'target_id' => (string) $ingredient->id]);
    }

    public function test_upload_rejects_files_that_are_not_images(): void
    {
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Salt', 'normalized_name' => 'salt']);

        $this->asAdmin()->post("/api/v1/admin/ingredients/{$ingredient->id}/image", [
            'image' => UploadedFile::fake()->createWithContent('notes.txt', 'not an image'),
        ], ['Accept' => 'application/json'])->assertStatus(422);

        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_customers_and_guests_cannot_upload_photos(): void
    {
        $category = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();

        $this->post("/api/v1/admin/categories/{$category->id}/image", ['image' => $this->png()], ['Accept' => 'application/json'])
            ->assertUnauthorized();
        $this->asAdmin('customer')->post("/api/v1/admin/categories/{$category->id}/image", ['image' => $this->png()], ['Accept' => 'application/json'])
            ->assertForbidden();

        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_category_photo_shows_in_public_and_admin_lists_and_is_removed_with_the_category(): void
    {
        $category = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();
        $url = $this->asAdmin()->post("/api/v1/admin/categories/{$category->id}/image", ['image' => $this->png()], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.image_url');

        $public = collect($this->getJson('/api/v1/categories')->assertOk()->json('data'))->firstWhere('id', $category->id);
        $this->assertSame($url, $public['image_url']);
        $admin = collect($this->asAdmin()->getJson('/api/v1/admin/categories')->assertOk()->json('data'))->firstWhere('id', $category->id);
        $this->assertSame($url, $admin['image_url']);

        $this->asAdmin()->deleteJson("/api/v1/admin/categories/{$category->id}")->assertNoContent();
        Storage::disk('public')->assertMissing($this->mediaPath($url));
    }

    public function test_published_recipe_photo_appears_in_catalog_list_and_details(): void
    {
        $recipe = $this->makePublishedRecipe(['source_title' => 'Fixture curry']);
        Storage::disk('public')->put('recipe_media/'.$recipe->id.'/a.png', base64_decode(self::PNG));
        $recipe->media()->create([
            'media_type' => 'image', 'storage_key' => 'recipe_media/'.$recipe->id.'/a.png', 'status' => 'ready',
            'published_at' => now(), 'sort_order' => 1, 'alt_text' => 'A bowl of curry',
        ]);
        RecipeMedia::query()->create([
            'recipe_id' => $recipe->id, 'media_type' => 'image', 'storage_key' => 'recipe_media/'.$recipe->id.'/hidden.png',
            'status' => 'deleted', 'sort_order' => 0,
        ]);

        $listed = $this->getJson('/api/v1/recipes')->assertOk()->json('data.0.image_url');
        $this->assertStringEndsWith('/api/v1/media/recipe_media/'.$recipe->id.'/a.png', $listed);

        $this->getJson("/api/v1/recipes/{$recipe->id}")->assertOk()
            ->assertJsonPath('data.image_url', $listed)
            ->assertJsonCount(1, 'data.images')
            ->assertJsonPath('data.images.0.alt_text', 'A bowl of curry');

        $this->get($listed)->assertOk();
    }

    public function test_media_route_only_serves_photo_folders(): void
    {
        Storage::disk('public')->put('private/secret.txt', 'secret');
        Storage::disk('public')->put('catalog-images/ingredient/1-abc.png', base64_decode(self::PNG));

        $this->get('/api/v1/media/private/secret.txt')->assertNotFound();
        $this->get('/api/v1/media/catalog-images/../private/secret.txt')->assertNotFound();
        $this->get('/api/v1/media/catalog-images/ingredient/missing.png')->assertNotFound();
        $this->get('/api/v1/media/catalog-images/ingredient/1-abc.png')->assertOk();
    }
}
