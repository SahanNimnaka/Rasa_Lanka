<?php

namespace App\Support;

use RuntimeException;

/**
 * Builds links that customers open in the customer frontend (not the API).
 *
 * The base URL comes only from configuration (`app.frontend_url`, env `FRONTEND_URL`);
 * no host is hardcoded here, and a missing value fails loudly instead of emailing a broken link.
 */
class FrontendUrl
{
    public const RESET_PASSWORD_PATH = '/reset-password';

    public static function base(): string
    {
        $base = rtrim((string) config('app.frontend_url'), '/');

        if ($base === '' || filter_var($base, FILTER_VALIDATE_URL) === false) {
            throw new RuntimeException('The customer frontend URL (FRONTEND_URL) is not configured.');
        }

        return $base;
    }

    /**
     * `{frontend}/reset-password?token=…&email=…` — the query names the reset screen reads.
     */
    public static function resetPassword(string $token, string $email): string
    {
        return self::base().self::RESET_PASSWORD_PATH.'?'.http_build_query(
            ['token' => $token, 'email' => $email],
            '',
            '&',
            PHP_QUERY_RFC3986,
        );
    }
}
