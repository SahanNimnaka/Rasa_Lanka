<?php

namespace App\Support;

use App\Exceptions\StorageUnavailableException;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

/**
 * The disks that hold uploaded files. Configured in config/filesystems.php
 * (MEDIA_DISK, PRIVATE_MEDIA_DISK) so production can use object storage.
 *
 * Writes and deletes go through the helpers below so a failure is never
 * silent: a disk set to throw raises an exception, a local disk returns
 * false, and both become StorageUnavailableException (HTTP 503).
 */
final class MediaStorage
{
    /** Admin-uploaded recipe and catalogue photos, streamed through /api/v1/media. */
    public static function disk(): Filesystem
    {
        return Storage::disk(self::diskName());
    }

    /** Name of the media disk, for records that must find it again later. */
    public static function diskName(): string
    {
        return (string) config('filesystems.media_disk', 'public');
    }

    /** Name of the private disk, for records that must find it again later. */
    public static function privateDiskName(): string
    {
        return (string) config('filesystems.private_media_disk', 'local');
    }

    /** Customers' temporary ingredient photos; never served publicly. */
    public static function privateDisk(): Filesystem
    {
        return Storage::disk(self::privateDiskName());
    }

    /** Stores the upload under $directory with a random name and returns its path. */
    public static function putFile(Filesystem $disk, string $directory, UploadedFile $file): string
    {
        return self::write(fn () => $disk->putFile($directory, $file));
    }

    /** Stores the upload as $directory/$name and returns its path. */
    public static function putFileAs(Filesystem $disk, string $directory, UploadedFile $file, string $name): string
    {
        return self::write(fn () => $disk->putFileAs($directory, $file, $name));
    }

    /**
     * Deletes the files or throws, so the caller keeps its database row and the
     * operation can be retried. Deleting a file that is already gone succeeds.
     *
     * @param  string|array<int, string>  $paths
     */
    public static function deleteOrFail(Filesystem $disk, string|array $paths): void
    {
        try {
            $deleted = $disk->delete($paths);
        } catch (Throwable $e) {
            throw StorageUnavailableException::during('delete a file', $e);
        }

        if ($deleted === false) {
            throw StorageUnavailableException::during('delete a file');
        }
    }

    /**
     * Deletes the files, reporting (not throwing) a failure. For clean-up where
     * the caller cannot keep a row to retry from.
     *
     * @param  string|array<int, string>  $paths
     */
    public static function tryDelete(Filesystem $disk, string|array $paths): bool
    {
        try {
            self::deleteOrFail($disk, $paths);

            return true;
        } catch (StorageUnavailableException $e) {
            report($e);

            return false;
        }
    }

    /**
     * Streams a stored file: 404 if it does not exist, 503 (no-store) if
     * storage fails. The CSP stops a file from running script if it is ever
     * opened directly instead of through an <img> or <video>.
     */
    public static function serve(Filesystem $disk, string $path, string $cacheControl): StreamedResponse
    {
        try {
            $exists = $disk->exists($path);
        } catch (Throwable $e) {
            throw StorageUnavailableException::during('check a file', $e);
        }

        if (! $exists) {
            abort(404);
        }

        try {
            return $disk->response($path, null, [
                'Cache-Control' => $cacheControl,
                'X-Content-Type-Options' => 'nosniff',
                'Content-Security-Policy' => "default-src 'none'; sandbox",
            ]);
        } catch (Throwable $e) {
            throw StorageUnavailableException::during('read a file', $e);
        }
    }

    /** @return array<int, string> */
    public static function files(Filesystem $disk, string $directory): array
    {
        try {
            return $disk->files($directory);
        } catch (Throwable $e) {
            throw StorageUnavailableException::during('list files', $e);
        }
    }

    /** @param  callable(): (string|false)  $put */
    private static function write(callable $put): string
    {
        try {
            $path = $put();
        } catch (Throwable $e) {
            throw StorageUnavailableException::during('store a file', $e);
        }

        if (! is_string($path) || $path === '') {
            throw StorageUnavailableException::during('store a file');
        }

        return $path;
    }
}
