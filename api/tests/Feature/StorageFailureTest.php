<?php

namespace Tests\Feature;

use App\Exceptions\StorageUnavailableException;
use App\Models\Ingredient;
use App\Models\IngredientImage;
use App\Models\RecipeMedia;
use App\Models\User;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Mockery;
use Mockery\MockInterface;
use RuntimeException;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * When object storage fails, nothing is half-saved: no row points at a file
 * that was never written, a row is kept while its file still exists, and the
 * client gets a retryable 503 that reveals nothing about the storage.
 */
class StorageFailureTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    /** What a storage provider might put in an error; it must never reach a client. */
    private const INTERNAL_DETAIL = 'AccessDenied bucket=rasalanka-private key=AKIAEXAMPLESECRET';

    protected function setUp(): void
    {
        parent::setUp();

        config(['filesystems.media_disk' => 'bucket', 'filesystems.private_media_disk' => 'private-bucket']);
        Storage::fake('bucket');
        Storage::fake('private-bucket');
        Exceptions::fake();
    }

    private function png(string $name = 'photo.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode(self::PNG));
    }

    private function asAdmin(): static
    {
        return $this->actingAs(User::factory()->create(['role' => 'super_admin']))->withSession(['mfa_verified' => true]);
    }

    /** Replaces a fake disk with one whose chosen operations fail; the rest still work. */
    private function breakDisk(string $name, callable $configure): MockInterface
    {
        $fake = Storage::disk($name);
        $mock = Mockery::mock(FilesystemAdapter::class, [$fake->getDriver(), $fake->getAdapter(), $fake->getConfig()])->makePartial();
        $configure($mock);
        Storage::set($name, $mock);

        return $mock;
    }

    private function failure(): RuntimeException
    {
        return new RuntimeException(self::INTERNAL_DETAIL);
    }

    private function assertStorageUnavailable(TestResponse $response): void
    {
        $response->assertStatus(503)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'storage_unavailable')
            ->assertJsonPath('error.message', StorageUnavailableException::PUBLIC_MESSAGE);
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
        $this->assertStringNotContainsString('AKIA', (string) $response->getContent());
        $this->assertStringNotContainsString('rasalanka-private', (string) $response->getContent());
    }

    public function test_object_storage_disk_is_configured_to_throw(): void
    {
        $this->assertTrue(config('filesystems.disks.s3.throw'));
    }

    // Customer ingredient photos (private disk)

    public function test_failed_customer_upload_creates_no_row(): void
    {
        $customer = $this->customer();

        foreach ([fn ($m) => $m->shouldReceive('putFileAs')->andThrow($this->failure()), fn ($m) => $m->shouldReceive('putFileAs')->andReturn(false)] as $break) {
            $this->breakDisk('private-bucket', $break);

            $this->assertStorageUnavailable(
                $this->asSessionUser($customer)->post('/api/v1/me/ingredient-images', ['image' => UploadedFile::fake()->image('dhal.jpg')], ['Accept' => 'application/json'])
            );
        }

        $this->assertSame(0, IngredientImage::query()->count());
        Exceptions::assertReported(StorageUnavailableException::class);
    }

    public function test_customer_upload_removes_the_file_when_the_row_cannot_be_saved(): void
    {
        $customer = $this->customer();
        IngredientImage::creating(fn () => throw new RuntimeException('database down'));

        $this->asSessionUser($customer)->post('/api/v1/me/ingredient-images', ['image' => UploadedFile::fake()->image('dhal.jpg')], ['Accept' => 'application/json'])
            ->assertStatus(500)
            ->assertJsonPath('error.message', 'An unexpected error occurred.');

        $this->assertSame([], Storage::disk('private-bucket')->allFiles());
        $this->assertSame(0, IngredientImage::query()->count());
    }

    public function test_failed_customer_delete_keeps_the_row_and_can_be_retried(): void
    {
        $customer = $this->customer();
        $id = $this->asSessionUser($customer)->post('/api/v1/me/ingredient-images', ['image' => UploadedFile::fake()->image('dhal.jpg')], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.id');
        $key = IngredientImage::query()->findOrFail($id)->storage_key;

        $this->breakDisk('private-bucket', fn ($m) => $m->shouldReceive('delete')->andThrow($this->failure()));
        $this->assertStorageUnavailable($this->asSessionUser($customer)->deleteJson('/api/v1/me/ingredient-images/'.$id));
        $this->assertDatabaseHas('ingredient_images', ['id' => $id]);

        $this->breakDisk('private-bucket', fn ($m) => $m->shouldReceive('delete')->andReturn(false));
        $this->assertStorageUnavailable($this->asSessionUser($customer)->deleteJson('/api/v1/me/ingredient-images/'.$id));
        $this->assertDatabaseHas('ingredient_images', ['id' => $id]);
        Storage::disk('private-bucket')->assertExists($key);

        Storage::fake('private-bucket');
        $this->asSessionUser($customer)->deleteJson('/api/v1/me/ingredient-images/'.$id)->assertOk();
        $this->assertDatabaseMissing('ingredient_images', ['id' => $id]);
    }

    public function test_prune_keeps_rows_whose_files_could_not_be_deleted(): void
    {
        $customer = $this->customer();
        $rows = [];
        foreach (['ok', 'stuck'] as $name) {
            Storage::disk('private-bucket')->put("ingredient_images/{$customer->id}/{$name}.jpg", 'x');
            $rows[$name] = IngredientImage::query()->create([
                'user_id' => $customer->id, 'storage_key' => "ingredient_images/{$customer->id}/{$name}.jpg",
                'original_name' => "{$name}.jpg", 'mime_type' => 'image/jpeg', 'file_size' => 1,
                'expires_at' => now()->subHour(),
            ]);
        }

        $fake = Storage::disk('private-bucket');
        $this->breakDisk('private-bucket', fn ($m) => $m->shouldReceive('delete')->andReturnUsing(
            fn ($path) => str_contains((string) $path, 'stuck') ? throw $this->failure() : $fake->delete($path),
        ));

        $this->artisan('ingredient-images:prune')->assertFailed();

        $this->assertDatabaseMissing('ingredient_images', ['id' => $rows['ok']->id]);
        $this->assertDatabaseHas('ingredient_images', ['id' => $rows['stuck']->id]);
        Exceptions::assertReported(StorageUnavailableException::class);

        // Storage is back: the next run finishes the job.
        Storage::set('private-bucket', $fake);
        $this->artisan('ingredient-images:prune')->assertSuccessful();
        $this->assertSame(0, IngredientImage::query()->count());
        $this->assertSame([], $fake->allFiles());
    }

    // Recipe media (public media disk)

    public function test_failed_recipe_media_upload_creates_no_row(): void
    {
        $recipe = $this->makePublishedRecipe(['source_title' => 'Fixture curry']);
        $this->breakDisk('bucket', fn ($m) => $m->shouldReceive('putFileAs')->andThrow($this->failure()));

        $this->assertStorageUnavailable(
            $this->asAdmin()->post("/api/v1/recipes/{$recipe->id}/media", ['media_type' => 'image', 'image' => $this->png()], ['Accept' => 'application/json'])
        );

        $this->assertSame(0, RecipeMedia::query()->count());
        $this->assertDatabaseMissing('admin_activity_logs', ['action' => 'recipe.media.create']);
    }

    public function test_recipe_media_upload_removes_the_file_when_the_row_cannot_be_saved(): void
    {
        $recipe = $this->makePublishedRecipe(['source_title' => 'Fixture curry']);
        RecipeMedia::creating(fn () => throw new RuntimeException('database down'));

        $this->asAdmin()->post("/api/v1/recipes/{$recipe->id}/media", ['media_type' => 'image', 'image' => $this->png()], ['Accept' => 'application/json'])
            ->assertStatus(500);

        $this->assertSame([], Storage::disk('bucket')->allFiles());
    }

    public function test_failed_recipe_media_delete_keeps_the_row(): void
    {
        $recipe = $this->makePublishedRecipe(['source_title' => 'Fixture curry']);
        $id = $this->asAdmin()->post("/api/v1/recipes/{$recipe->id}/media", ['media_type' => 'image', 'image' => $this->png()], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.id');

        $this->breakDisk('bucket', fn ($m) => $m->shouldReceive('delete')->andThrow($this->failure()));
        $this->assertStorageUnavailable($this->asAdmin()->deleteJson("/api/v1/recipes/{$recipe->id}/media/{$id}"));

        $this->assertDatabaseHas('recipe_media', ['id' => $id]);
        $this->assertDatabaseMissing('admin_activity_logs', ['action' => 'recipe.media.delete']);
    }

    // Catalogue photos (public media disk, no database rows)

    public function test_failed_catalogue_upload_keeps_the_current_photo(): void
    {
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Coconut', 'normalized_name' => 'coconut']);
        $url = $this->asAdmin()->post("/api/v1/admin/ingredients/{$ingredient->id}/image", ['image' => $this->png()], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.image_url');
        $fake = Storage::disk('bucket');
        $before = $fake->allFiles();

        // The upload itself fails.
        $this->breakDisk('bucket', fn ($m) => $m->shouldReceive('putFileAs')->andThrow($this->failure()));
        $this->assertStorageUnavailable($this->asAdmin()->post("/api/v1/admin/ingredients/{$ingredient->id}/image", ['image' => $this->png('new.png')], ['Accept' => 'application/json']));
        $this->assertSame($before, $fake->allFiles());

        // The upload works but the old photo cannot be removed: the new one is undone.
        $this->breakDisk('bucket', fn ($m) => $m->shouldReceive('delete')->andReturnUsing(
            fn ($paths) => in_array($before[0], (array) $paths, true) ? throw $this->failure() : $fake->delete($paths),
        ));
        $this->assertStorageUnavailable($this->asAdmin()->post("/api/v1/admin/ingredients/{$ingredient->id}/image", ['image' => $this->png('new.png')], ['Accept' => 'application/json']));
        $this->assertSame($before, $fake->allFiles());

        Storage::set('bucket', $fake);
        $this->getJson("/api/v1/ingredients/{$ingredient->id}")->assertOk()->assertJsonPath('data.image_url', $url);
    }

    public function test_failed_catalogue_photo_removal_reports_503_and_keeps_the_photo(): void
    {
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Coconut', 'normalized_name' => 'coconut']);
        $this->asAdmin()->post("/api/v1/admin/ingredients/{$ingredient->id}/image", ['image' => $this->png()], ['Accept' => 'application/json'])->assertCreated();
        $before = Storage::disk('bucket')->allFiles();

        $this->breakDisk('bucket', fn ($m) => $m->shouldReceive('delete')->andThrow($this->failure()));
        $this->assertStorageUnavailable($this->asAdmin()->deleteJson("/api/v1/admin/ingredients/{$ingredient->id}/image"));

        $this->assertSame($before, Storage::disk('bucket')->allFiles());
        $this->assertDatabaseMissing('admin_activity_logs', ['action' => 'ingredient.image_remove']);
    }

    public function test_pages_still_load_without_photos_when_the_listing_fails(): void
    {
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Coconut', 'normalized_name' => 'coconut']);
        $this->breakDisk('bucket', fn ($m) => $m->shouldReceive('files')->andThrow($this->failure()));

        $this->getJson("/api/v1/ingredients/{$ingredient->id}")->assertOk()->assertJsonPath('data.image_url', null);
        Exceptions::assertReported(StorageUnavailableException::class);
    }

    // Public media route

    public function test_media_route_returns_an_uncached_503_when_storage_fails(): void
    {
        Storage::disk('bucket')->put('catalog-images/ingredient/1-abc.png', base64_decode(self::PNG));
        $this->breakDisk('bucket', fn ($m) => $m->shouldReceive('exists')->andThrow($this->failure()));

        $response = $this->get('/api/v1/media/catalog-images/ingredient/1-abc.png', ['Accept' => 'application/json']);

        $this->assertStorageUnavailable($response);
        $this->assertStringNotContainsString('public', (string) $response->headers->get('Cache-Control'));
        $this->assertSame([], $response->headers->getCookies());
    }
}
