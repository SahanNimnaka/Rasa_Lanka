<?php

namespace App\Validation;

use App\Models\Recipe;
use App\Models\RecipeSource;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Source/provenance rules. URLs and attribution are stored as submitted and
 * never generated; each source must carry at least one identifying field.
 */
final class RecipeSourceRules
{
    public const RIGHTS_STATUSES = ['unreviewed', 'approved', 'restricted', 'unknown'];

    public const IDENTIFYING_FIELDS = ['source_id', 'source_title', 'source_url', 'source_reference'];

    /**
     * @return array<string, mixed>
     */
    public static function rules(bool $partial, string $prefix = '', ?Recipe $recipe = null, ?RecipeSource $source = null): array
    {
        $optional = $partial ? ['sometimes', 'nullable'] : ['nullable'];

        $sourceIdUniqueness = $recipe === null
            ? 'distinct'
            : Rule::unique('recipe_sources', 'source_id')
                ->where('recipe_id', $recipe->getKey())
                ->ignore($source?->getKey());

        $rules = [
            $prefix.'source_id' => [...$optional, 'string', 'max:120', $sourceIdUniqueness],
            $prefix.'source_title' => [...$optional, 'string', 'max:500'],
            $prefix.'source_url' => [...$optional, 'string', 'max:2048', 'url:http,https'],
            $prefix.'source_workbook' => [...$optional, 'string', 'max:255'],
            $prefix.'source_sheet' => [...$optional, 'string', 'max:120'],
            $prefix.'source_row' => [...$optional, 'integer', 'between:1,2147483647'],
            $prefix.'source_reference' => [...$optional, 'string', 'max:2000'],
            $prefix.'rights_status' => ['sometimes', 'string', Rule::in(self::RIGHTS_STATUSES)],
            $prefix.'verified_at' => [...$optional, 'date'],
            $prefix.'evidence_notes' => [...$optional, 'string', 'max:5000'],
        ];

        if (! $partial) {
            $others = fn (string $field): string => implode(',', array_map(
                fn (string $other): string => $prefix.$other,
                array_values(array_diff(self::IDENTIFYING_FIELDS, [$field])),
            ));

            foreach (self::IDENTIFYING_FIELDS as $field) {
                $rules[$prefix.$field][] = 'required_without_all:'.$others($field);
            }
        }

        return $rules;
    }

    /**
     * @param  array<string, mixed>  $state  The source's resulting attribute values.
     */
    public static function validateIdentity(Validator $validator, array $state, string $prefix = ''): void
    {
        foreach (self::IDENTIFYING_FIELDS as $field) {
            if (($state[$field] ?? null) !== null) {
                return;
            }
        }

        $validator->errors()->add(
            $prefix.'source_title',
            'A source must keep at least one of source_id, source_title, source_url or source_reference.',
        );
    }
}
