<?php

namespace App\Validation;

use App\Models\Recipe;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Recipe-level rules. Source wording and display wording are separate fields;
 * numeric yield/time values must state the evidence basis that supports them.
 * Publication and validation workflow fields are not writable in Step 3.
 */
final class RecipeFieldRules
{
    public const YIELD_BASES = ['unknown', 'source_stated', 'assumed', 'interpreted', 'conflicting'];

    public const TIME_BASES = ['unknown', 'source_stated', 'derived', 'estimated', 'conflicting'];

    /** Numeric value field => evidence basis field. */
    public const VALUE_BASIS_PAIRS = [
        'base_servings' => 'yield_basis',
        'preparation_minutes' => 'preparation_time_basis',
        'cooking_minutes' => 'cooking_time_basis',
        'total_minutes' => 'total_time_basis',
    ];

    /**
     * @return array<string, mixed>
     */
    public static function rules(bool $partial, ?Recipe $recipe = null): array
    {
        $required = $partial ? ['sometimes', 'required'] : ['required'];
        $optional = $partial ? ['sometimes', 'nullable'] : ['nullable'];
        $minutes = [...$optional, 'integer', 'between:0,100000'];

        return [
            'source_recipe_id' => [...$optional, 'string', 'max:100', Rule::unique('recipes', 'source_recipe_id')->ignore($recipe?->getKey())],
            'source_title' => [...$required, 'string', 'max:500'],
            'display_title' => [...$optional, 'string', 'max:500'],
            'source_category_label' => [...$required, 'string', 'max:100'],
            'category' => [...$required, 'string', Rule::exists('recipe_categories', 'slug')],
            'categories' => ['prohibited'],
            'category_id' => ['prohibited'],
            'origin_label' => [...$optional, 'string', 'max:100'],
            'recipe_type_source' => [...$optional, 'string', 'max:500'],
            'cooking_variation_source' => [...$optional, 'string', 'max:500'],
            'region_source' => [...$optional, 'string', 'max:500'],
            'source_description' => [...$optional, 'string', 'max:10000'],
            'display_description' => [...$optional, 'string', 'max:10000'],
            'source_yield_text' => [...$optional, 'string', 'max:500'],
            'base_servings' => [...$optional, 'numeric', 'gt:0', 'max:9999999.999', 'decimal:0,3'],
            'yield_basis' => ['sometimes', 'string', Rule::in(self::YIELD_BASES)],
            'source_preparation_time_text' => [...$optional, 'string', 'max:500'],
            'preparation_minutes' => $minutes,
            'preparation_time_basis' => ['sometimes', 'string', Rule::in(self::TIME_BASES)],
            'source_cooking_time_text' => [...$optional, 'string', 'max:500'],
            'cooking_minutes' => $minutes,
            'cooking_time_basis' => ['sometimes', 'string', Rule::in(self::TIME_BASES)],
            'source_total_time_text' => [...$optional, 'string', 'max:500'],
            'total_minutes' => $minutes,
            'total_time_basis' => ['sometimes', 'string', Rule::in(self::TIME_BASES)],
            'source_method_text' => [...$optional, 'string', 'max:20000'],
            'publication_status' => ['prohibited'],
            'validation_status' => ['prohibited'],
            'published_at' => ['prohibited'],
            'archived_at' => ['prohibited'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function messages(): array
    {
        return [
            'categories.prohibited' => 'A recipe has exactly one main category; send a single category slug in "category".',
            'category_id.prohibited' => 'Send the category slug in "category".',
            'publication_status.prohibited' => 'Publication status cannot be changed through this endpoint.',
            'validation_status.prohibited' => 'Validation status cannot be changed through this endpoint.',
            'published_at.prohibited' => 'Publication dates cannot be changed through this endpoint.',
            'archived_at.prohibited' => 'Use the archive endpoint to archive a recipe.',
        ];
    }

    /**
     * A numeric yield/time value is evidence-dependent: it must not be stored
     * with an "unknown" basis.
     *
     * @param  array<string, mixed>  $state  The recipe's resulting attribute values.
     */
    public static function validateEvidenceBasis(Validator $validator, array $state): void
    {
        foreach (self::VALUE_BASIS_PAIRS as $valueField => $basisField) {
            if (($state[$valueField] ?? null) !== null && ($state[$basisField] ?? 'unknown') === 'unknown') {
                $validator->errors()->add(
                    $basisField,
                    "State the evidence basis for {$valueField}; it cannot be 'unknown' when a value is provided.",
                );
            }
        }
    }
}
