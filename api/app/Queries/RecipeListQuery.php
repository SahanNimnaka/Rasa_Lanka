<?php

namespace App\Queries;

use App\Models\Recipe;
use App\Support\CaseInsensitiveSearch;
use Illuminate\Database\Eloquent\Builder;

/**
 * Applies validated listing parameters as database clauses. Sorting uses a
 * fixed allow-list and always ends with the primary key for stable pages.
 */
final class RecipeListQuery
{
    private const TITLE_EXPRESSION = 'coalesce(display_title, source_title)';

    /**
     * @param  Builder<Recipe>  $query
     * @param  array<string, mixed>  $params  Validated request parameters.
     * @return Builder<Recipe>
     */
    public static function apply(Builder $query, array $params, string $newestColumn): Builder
    {
        $term = trim((string) ($params['q'] ?? ''));
        if ($term !== '') {
            CaseInsensitiveSearch::apply($query, self::TITLE_EXPRESSION, $term);
        }

        if (! empty($params['category'])) {
            $query->whereHas('category', fn (Builder $category) => $category->where('slug', $params['category']));
        }

        foreach (['publication_status', 'validation_status', 'source_recipe_id'] as $exactFilter) {
            if (isset($params[$exactFilter])) {
                $query->where($exactFilter, $params[$exactFilter]);
            }
        }

        match ($params['sort'] ?? 'name') {
            'newest' => $query->orderByDesc($newestColumn)->orderByDesc('id'),
            'updated' => $query->orderByDesc('updated_at')->orderByDesc('id'),
            default => $query->orderByRaw('lower('.self::TITLE_EXPRESSION.') asc')->orderBy('id'),
        };

        return $query;
    }
}
