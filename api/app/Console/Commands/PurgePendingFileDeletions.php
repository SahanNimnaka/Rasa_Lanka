<?php

namespace App\Console\Commands;

use App\Models\PendingFileDeletion;
use App\Support\FileDeletionQueue;
use Illuminate\Console\Command;

/**
 * Retries file deletions that failed earlier (see FileDeletionQueue). Runs
 * hourly from routes/console.php; a record is removed only once its file is
 * confirmed deleted.
 */
class PurgePendingFileDeletions extends Command
{
    protected $signature = 'media:purge-pending';

    protected $description = 'Retry deleting stored files whose database rows were already removed';

    public function handle(): int
    {
        $failed = 0;
        $total = 0;

        PendingFileDeletion::query()->chunkById(200, function ($records) use (&$failed, &$total): void {
            $total += $records->count();
            $failed += FileDeletionQueue::process($records);
        });

        $this->info('Deleted '.($total - $failed)." of {$total} pending file(s).");

        if ($failed > 0) {
            $this->error("{$failed} file(s) could not be deleted and stay recorded for the next run.");

            return self::FAILURE;
        }

        return self::SUCCESS;
    }
}
