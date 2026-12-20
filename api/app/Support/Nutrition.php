<?php

namespace App\Support;

use Closure;
use Illuminate\Database\QueryException;

final class Nutrition
{
    /**
     * Runs a query that loads nutrition for public pages. Production migrations
     * are run by hand after a deployment, so the table can be missing for a
     * while; recipes and ingredients must keep working without it.
     */
    public static function load(Closure $load): void
    {
        try {
            $load();
        } catch (QueryException $e) {
            if (! self::isMissingTable($e)) {
                throw $e;
            }
            report($e);
        }
    }

    private static function isMissingTable(QueryException $e): bool
    {
        return str_contains($e->getMessage(), 'nutrition_facts')
            && ($e->getCode() === '42P01' || str_contains($e->getMessage(), 'no such table'));
    }
}
