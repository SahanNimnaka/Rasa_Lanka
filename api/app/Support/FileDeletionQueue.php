<?php

namespace App\Support;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Best-effort cleanup for files whose database row could not be created.
 * Deletion failures are logged (with disk, key, and reason) so the orphaned
 * file can be found and removed by the scheduled prune/manual cleanup.
 */
final class FileDeletionQueue
{
    public static function discard(string $diskName, string $storageKey, string $reason): void
    {
        try {
            Storage::disk($diskName)->delete($storageKey);
        } catch (Throwable $e) {
            Log::warning('Queued file deletion failed; orphaned file remains on disk.', [
                'disk' => $diskName,
                'storage_key' => $storageKey,
                'reason' => $reason,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
