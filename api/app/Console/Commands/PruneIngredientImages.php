<?php

namespace App\Console\Commands;

use App\Models\IngredientImage;
use App\Support\MediaStorage;
use Illuminate\Console\Command;

/**
 * Deletes customers' ingredient photos once they expire (24 hours after
 * upload, DECISION_REGISTER P3-11): the file first, then its row. Runs
 * hourly from routes/console.php.
 */
class PruneIngredientImages extends Command
{
    protected $signature = 'ingredient-images:prune';

    protected $description = 'Delete customer ingredient photos that have passed their 24-hour expiry';

    public function handle(): int
    {
        $disk = MediaStorage::privateDisk();
        $deleted = 0;

        IngredientImage::query()
            ->where('expires_at', '<=', now())
            ->chunkById(200, function ($images) use ($disk, &$deleted): void {
                foreach ($images as $image) {
                    $disk->delete($image->storage_key);
                    $image->delete();
                    $deleted++;
                }
            });

        $this->info("Deleted {$deleted} expired ingredient photo(s).");

        return self::SUCCESS;
    }
}
