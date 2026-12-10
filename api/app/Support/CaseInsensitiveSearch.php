<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Database-side "contains" search that treats user input literally.
 * LIKE wildcards are escaped and an explicit ESCAPE clause is used so the
 * behaviour is identical on PostgreSQL and SQLite.
 */
final class CaseInsensitiveSearch
{
    /**
     * @param  Builder<Model>  $query
     * @param  string  $sqlExpression  A trusted, developer-supplied column expression.
     */
    public static function apply(Builder $query, string $sqlExpression, string $term): void
    {
        $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower($term));

        $query->whereRaw("lower({$sqlExpression}) like ? escape '\\'", ['%'.$escaped.'%']);
    }
}
