<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\IngredientImage;
use App\Models\PendingFileDeletion;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Storage;
use Mockery;
use RuntimeException;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * Files whose rows are gone are recorded before they are deleted, kept on
 * record when storage fails, and retried hourly by media:purge-pending.
 */
class PendingFileDeletionTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    private FilesystemAdapter $bucket;

    protected function setUp(): void
    {
        parent::setUp();

        config(['filesystems.media_disk' => 'bucket', 'filesystems.private_media_disk' => 'private-bucket']);
        $this->bucket = Storage::fake('bucket');
        Storage::fake('private-bucket');
        Exceptions::fake();
    }

    private function asAdmin(): static
    {
        return $this->actingAs(User::factory()->create(['role' => 'super_admin']))->withSession(['mfa_verified' => true]);
    }

    /** Makes deleting fail on a disk; everything else still works. */
    private function failDeletes(string $name): void
    {
        $fake = Storage::disk($name);
        $mock = Mockery::mock(FilesystemAdapter::class, [$fake->getDriver(), $fake->getAdapter(), $fake->getConfig()])->makePartial();
        $mock->shouldReceive('delete')->andThrow(new RuntimeException('AccessDenied bucket=secret-bucket'));
        Storage::set($name, $mock);
    }

    /** @return array{Recipe, array<int, string>} */
    private function archivedRecipeWithPhotos(): array
    {
        $recipe = $this->makeRecipe(['publication_status' => 'archived', 'archived_at' => now()]);
        $keys = [];
        foreach (['a', 'b'] as $name) {
            $keys[] = $key = "recipe_media/{$recipe->id}/{$name}.png";
            $this->bucket->put($key, base64_decode(self::PNG));
            $recipe->media()->create(['media_type' => 'image', 'storage_key' => $key, 'status' => 'ready', 'sort_order' => 0]);
        }

        return [$recipe, $keys];
    }

    public function test_deleting_a_recipe_removes_its_files_and_leaves_no_records(): void
    {
        [$recipe, $keys] = $this->archivedRecipeWithPhotos();

        $this->asAdmin()->deleteJson("/api/v1/recipes/{$recipe->id}")->assertNoContent();

        $this->assertDatabaseMissing('recipes', ['id' => $recipe->id]);
        foreach ($keys as $key) {
            $this->bucket->assertMissing($key);
        }
        $this->assertSame(0, PendingFileDeletion::query()->count());
    }

    public function test_files_that_fail_to_delete_stay_recorded_and_are_retried_hourly(): void
    {
        [$recipe, $keys] = $this->archivedRecipeWithPhotos();
        $this->failDeletes('bucket');

        // The recipe is still deleted; the files are recorded, not forgotten.
        $this->asAdmin()->deleteJson("/api/v1/recipes/{$recipe->id}")->assertNoContent();
        $this->assertDatabaseMissing('recipes', ['id' => $recipe->id]);

        $records = PendingFileDeletion::query()->orderBy('id')->get();
        $this->assertSame($keys, $records->pluck('storage_key')->all());
        $this->assertSame(['bucket'], $records->pluck('disk')->unique()->values()->all());
        $this->assertSame(['recipe.delete'], $records->pluck('reason')->unique()->values()->all());
        $this->assertSame([1, 1], $records->pluck('attempts')->all());
        // Only the exception class is stored: no provider message or bucket name.
        $this->assertSame([RuntimeException::class], $records->pluck('last_error')->unique()->values()->all());

        // Storage still failing: the retry keeps the records and reports failure.
        $this->artisan('media:purge-pending')->assertFailed();
        $this->assertSame([2, 2], PendingFileDeletion::query()->orderBy('id')->pluck('attempts')->all());

        // Storage is back: the next run finishes the job.
        Storage::set('bucket', $this->bucket);
        $this->artisan('media:purge-pending')->assertSuccessful();
        $this->assertSame(0, PendingFileDeletion::query()->count());
        foreach ($keys as $key) {
            $this->bucket->assertMissing($key);
        }
    }

    public function test_a_rolled_back_recipe_deletion_keeps_the_recipe_its_files_and_no_records(): void
    {
        [$recipe, $keys] = $this->archivedRecipeWithPhotos();
        AdminActivityLog::creating(fn () => throw new RuntimeException('database down'));

        $this->asAdmin()->deleteJson("/api/v1/recipes/{$recipe->id}")->assertStatus(500);

        $this->assertDatabaseHas('recipes', ['id' => $recipe->id]);
        $this->assertSame(2, $recipe->media()->count());
        foreach ($keys as $key) {
            $this->bucket->assertExists($key);
        }
        $this->assertSame(0, PendingFileDeletion::query()->count());
    }

    public function test_an_upload_clean_up_that_fails_is_recorded_for_retry(): void
    {
        $customer = $this->customer();
        IngredientImage::creating(fn () => throw new RuntimeException('database down'));
        $this->failDeletes('private-bucket');

        $this->asSessionUser($customer)->post('/api/v1/me/ingredient-images', ['image' => UploadedFile::fake()->image('dhal.jpg')], ['Accept' => 'application/json'])
            ->assertStatus(500);

        $record = PendingFileDeletion::query()->sole();
        $this->assertSame('private-bucket', $record->disk);
        $this->assertSame('ingredient_image.upload_failed', $record->reason);
        $this->assertStringStartsWith("ingredient_images/{$customer->id}/", $record->storage_key);
        $this->assertSame(0, IngredientImage::query()->count());
    }

    public function test_retry_runs_hourly_from_the_scheduler_without_overlapping(): void
    {
        $event = collect(app(Schedule::class)->events())
            ->first(fn ($event) => str_contains((string) $event->command, 'media:purge-pending'));

        $this->assertNotNull($event);
        $this->assertSame('0 * * * *', $event->expression);
        $this->assertTrue($event->withoutOverlapping);
    }
}
