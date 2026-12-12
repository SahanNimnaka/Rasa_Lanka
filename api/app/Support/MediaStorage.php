<?php

namespace App\Support;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\Storage;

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
}
