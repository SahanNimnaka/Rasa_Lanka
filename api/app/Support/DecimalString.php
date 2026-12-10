<?php

namespace App\Support;

/**
 * Serializes database decimals as exact strings without padding zeros, so
 * "1.5000" becomes "1.5" and "2.0000" becomes "2". Values are never rounded
 * or converted to floats.
 */
final class DecimalString
{
    public static function format(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $string = (string) $value;

        if (! str_contains($string, '.')) {
            return $string;
        }

        return rtrim(rtrim($string, '0'), '.');
    }
}
