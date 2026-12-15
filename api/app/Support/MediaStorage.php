<?php

namespace App\Support;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * The disks that hold uploaded files. Configured in config/filesystems.php
 * (MEDIA_DISK, PRIVATE_MEDIA_DISK) so production can use object storage.
 */
final class MediaStorage
{
    /** Admin-uploaded recipe and catalogue photos, streamed through /api/v1/media. */
    public static function disk(): Filesystem
    {
        return Storage::disk((string) config('filesystems.media_disk', 'public'));
    }

    /** Customers' temporary ingredient photos; never served publicly. */
    public static function privateDisk(): Filesystem
    {
        return Storage::disk((string) config('filesystems.private_media_disk', 'local'));
    }

    public static function privateDiskName(): string
    {
        return (string) config('filesystems.private_media_disk', 'local');
    }

    /**
     * Store an uploaded file on the given disk under $path, returning the
     * storage key. Throws when storage fails so callers can abort before
     * creating any database row pointing at a missing file.
     */
    public static function putFile(Filesystem $disk, string $path, UploadedFile $file): string
    {
        $stored = $disk->putFile($path, $file);

        if ($stored === false || $stored === '') {
            throw new RuntimeException('Failed to store uploaded file.');
        }

        return $stored;
    }

    /**
     * Delete a file, treating an already-missing file as deleted but throwing
     * when the storage backend reports a failure.
     */
    public static function deleteOrFail(Filesystem $disk, string $path): void
    {
        if (! $disk->exists($path)) {
            return;
        }

        if (! $disk->delete($path)) {
            throw new RuntimeException("Failed to delete stored file: {$path}");
        }
    }
}
