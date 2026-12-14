<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\IngredientImage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * Uploads go to the configured media disks (MEDIA_DISK, PRIVATE_MEDIA_DISK)
 * so production can use object storage, and customers' temporary photos are
 * private and pruned after expiry.
 */
class MediaStorageTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    private function png(string $name = 'photo.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode(self::PNG));
    }

    public function test_catalogue_photos_use_the_configured_media_disk_and_are_served_from_it(): void
    {
        config(['filesystems.media_disk' => 'bucket']);
        Storage::fake('bucket');
        Storage::fake('public');
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Coconut', 'normalized_name' => 'coconut']);
        $admin = User::factory()->create(['role' => 'super_admin']);

        $url = $this->actingAs($admin)->withSession(['mfa_verified' => true])
            ->post("/api/v1/admin/ingredients/{$ingredient->id}/image", ['image' => $this->png()], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.image_url');

        $path = substr((string) parse_url($url, PHP_URL_PATH), strlen('/api/v1/media/'));
        Storage::disk('bucket')->assertExists($path);
        $this->assertSame([], Storage::disk('public')->allFiles());

        $this->getJson("/api/v1/ingredients/{$ingredient->id}")->assertOk()->assertJsonPath('data.image_url', $url);
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/png');
    }

    public function test_customer_photos_are_stored_privately_and_never_given_a_url(): void
    {
        config(['filesystems.private_media_disk' => 'private-bucket']);
        Storage::fake('private-bucket');
        Storage::fake('public');
        $customer = $this->customer();

        $response = $this->asSessionUser($customer)->post('/api/v1/me/ingredient-images', ['image' => UploadedFile::fake()->image('dhal.jpg')], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.url', null);

        $key = $response->json('data.storage_key');
        Storage::disk('private-bucket')->assertExists($key);
        $this->assertSame([], Storage::disk('public')->allFiles());
        // The public media route only serves recipe and catalogue folders.
        $this->get('/api/v1/media/'.$key)->assertNotFound();

        $this->asSessionUser($customer)->deleteJson('/api/v1/me/ingredient-images/'.$response->json('data.id'))->assertOk();
        Storage::disk('private-bucket')->assertMissing($key);
    }

    public function test_customer_photo_upload_rejects_non_images(): void
    {
        Storage::fake(config('filesystems.private_media_disk'));

        $this->asSessionUser($this->customer())
            ->post('/api/v1/me/ingredient-images', ['image' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf')], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonPath('error.details.image.0', 'Only JPG, PNG and WebP images are supported.');
    }

    public function test_prune_deletes_only_expired_customer_photos(): void
    {
        config(['filesystems.private_media_disk' => 'private-bucket']);
        Storage::fake('private-bucket');
        $customer = User::factory()->create();
        $disk = Storage::disk('private-bucket');

        $make = function (string $key, $expiresAt) use ($customer, $disk): IngredientImage {
            $disk->put($key, 'photo');

            return IngredientImage::query()->create([
                'user_id' => $customer->id,
                'storage_key' => $key,
                'original_name' => basename($key),
                'mime_type' => 'image/jpeg',
                'file_size' => 5,
                'expires_at' => $expiresAt,
            ]);
        };
        $expired = $make('ingredient_images/1/old.jpg', now()->subMinute());
        $current = $make('ingredient_images/1/new.jpg', now()->addHours(5));

        $this->artisan('ingredient-images:prune')
            ->expectsOutput('Deleted 1 expired ingredient photo(s).')
            ->assertSuccessful();

        $this->assertModelMissing($expired);
        $this->assertModelExists($current);
        $disk->assertMissing('ingredient_images/1/old.jpg');
        $disk->assertExists('ingredient_images/1/new.jpg');
    }

    public function test_prune_runs_hourly_from_the_scheduler(): void
    {
        $this->artisan('schedule:list')
            ->expectsOutputToContain('ingredient-images:prune')
            ->assertSuccessful();
    }
}
