<?php

namespace App\Support;

use App\Models\PendingFileDeletion;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Deletes files whose database rows are already gone, without ever losing
 * track of one: each file is recorded first, and the record is removed only
 * once storage confirms the deletion. Failures stay recorded and
 * media:purge-pending retries them hourly. Deleting a file that is already
 * gone succeeds, so retries are always safe.
 */
final class FileDeletionQueue
{
    /**
     * Records the files. Call inside the transaction that removes their rows,
     * so either the rows survive or the records are committed with the change.
     *
     * @param  array<int, string>  $keys
     * @return Collection<int, PendingFileDeletion>
     */
    public static function record(string $disk, array $keys, string $reason): Collection
    {
        return collect(array_values(array_unique($keys)))->map(fn (string $key) => PendingFileDeletion::query()->create([
            'disk' => $disk,
            'storage_key' => $key,
            'reason' => $reason,
        ]));
    }

    /**
     * Tries to delete each recorded file; returns how many are still pending.
     *
     * @param  iterable<PendingFileDeletion>  $records
     */
    public static function process(iterable $records): int
    {
        $failed = 0;

        foreach ($records as $record) {
            try {
                MediaStorage::deleteOrFail(Storage::disk($record->disk), $record->storage_key);
                $record->delete();
            } catch (Throwable $e) {
                report($e);
                $failed++;
                $record->forceFill([
                    'attempts' => $record->attempts + 1,
                    // The underlying cause's class only, never its message.
                    'last_error' => mb_substr(($e->getPrevious() ?? $e)::class, 0, 255),
                    'last_attempt_at' => now(),
                ])->save();
            }
        }

        return $failed;
    }

    /**
     * Removes files that no row will ever point at (clean-up after a failed
     * upload). Records them first; if even that fails (the database is
     * down), falls back to a reported best-effort delete.
     *
     * @param  string|array<int, string>  $keys
     */
    public static function discard(string $disk, string|array $keys, string $reason): void
    {
        $keys = (array) $keys;

        try {
            $records = self::record($disk, $keys, $reason);
        } catch (Throwable $e) {
            report($e);
            MediaStorage::tryDelete(Storage::disk($disk), $keys);

            return;
        }

        self::process($records);
    }
}
