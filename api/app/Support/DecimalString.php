<?php

namespace App\Support;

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
