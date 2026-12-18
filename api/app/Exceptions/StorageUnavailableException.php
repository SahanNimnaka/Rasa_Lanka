<?php

namespace App\Exceptions;

use App\Http\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use RuntimeException;
use Throwable;

/**
 * File storage (the media disks) refused or failed an operation. The original
 * error is kept as the previous exception, so it is logged in full, while the
 * client only sees a fixed message and can retry: nothing was half-saved.
 */
class StorageUnavailableException extends RuntimeException
{
    public const PUBLIC_MESSAGE = 'File storage is temporarily unavailable. Please try again.';

    public static function during(string $operation, ?Throwable $previous = null): self
    {
        return new self("Media storage failed to {$operation}.", 0, $previous);
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'error' => ['code' => 'storage_unavailable', 'message' => self::PUBLIC_MESSAGE],
            'meta' => ['api_version' => ApiResponse::API_VERSION],
        ], 503, ['Cache-Control' => 'no-store', 'Retry-After' => '30']);
    }
}
