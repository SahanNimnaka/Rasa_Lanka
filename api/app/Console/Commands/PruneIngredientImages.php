<?php

namespace App\Console\Commands;

use App\Models\IngredientImage;
use App\Support\MediaStorage;
use Illuminate\Console\Command;

/**
 * Deletes customers' ingredient photos once they expire (24 hours after
 * upload, DECISION_REGISTER P3-11): the file first, then its row, which is
 * kept if the file could not be deleted. Runs hourly from routes/console.php.
 */
class PruneIngredientImages extends Command
{
    protected $signature = 'ingredient-images:prune';

    protected $description = 'Delete customer ingredient photos that have passed their 24-hour expiry';

    public function handle(): int
    {
        $disk = MediaStorage::privateDisk();
        $deleted = 0;
        $failed = 0;

        IngredientImage::query()
            ->where('expires_at', '<=', now())
            ->chunkById(200, function ($images) use ($disk, &$deleted, &$failed): void {
                foreach ($images as $image) {
                    // Keep the row when its file could not be deleted, so the
                    // next run retries instead of leaving an untracked file.
                    if (! MediaStorage::tryDelete($disk, $image->storage_key)) {
                        $failed++;

                        continue;
                    }

                    $image->delete();
                    $deleted++;
                }
            });

        $this->info("Deleted {$deleted} expired ingredient photo(s).");

        if ($failed > 0) {
            $this->error("Could not delete {$failed} photo file(s); their rows were kept for the next run.");

            return self::FAILURE;
        }

        return self::SUCCESS;
    }
}
