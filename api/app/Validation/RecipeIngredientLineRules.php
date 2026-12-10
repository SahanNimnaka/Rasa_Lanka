<?php

namespace App\Validation;

use App\Models\Recipe;
use App\Models\RecipeIngredient;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Rules for one recipe ingredient line. Original wording (name, quantity text,
 * unit text) is stored exactly as submitted; parsed quantity fields are
 * optional and only accepted in the shape the source evidence supports.
 */
final class RecipeIngredientLineRules
{
    public const QUANTITY_KINDS = ['exact', 'range', 'qualitative', 'unspecified', 'missing', 'ambiguous', 'unparsed'];

    /**
     * @return array<string, mixed>
     */
    public static function rules(bool $partial, string $prefix = '', ?Recipe $recipe = null, ?RecipeIngredient $line = null): array
    {
        $required = $partial ? ['sometimes', 'required'] : ['required'];
        $optional = $partial ? ['sometimes', 'nullable'] : ['nullable'];

        $orderUniqueness = $recipe === null
            ? 'distinct'
            : Rule::unique('recipe_ingredients', 'source_order')
                ->where('recipe_id', $recipe->getKey())
                ->ignore($line?->getKey());

        return [
            $prefix.'source_order' => [...$required, 'integer', 'between:1,32767', $orderUniqueness],
            $prefix.'source_ingredient_name' => [...$required, 'string', 'max:500'],
            $prefix.'ingredient_id' => [...$optional, 'integer', Rule::exists('ingredients', 'id')],
            $prefix.'source_line_id' => [...$optional, 'string', 'max:120'],
            $prefix.'source_ingredient_category' => [...$optional, 'string', 'max:255'],
            $prefix.'source_is_main_ingredient' => [...$optional, 'boolean'],
            $prefix.'original_quantity_text' => [...$optional, 'string', 'max:500'],
            $prefix.'original_unit_text' => [...$optional, 'string', 'max:255'],
            $prefix.'quantity_kind' => ['sometimes', 'string', Rule::in(self::QUANTITY_KINDS)],
            $prefix.'quantity_value' => [...$optional, 'numeric', 'min:0', 'max:99999999.9999', 'decimal:0,4'],
            $prefix.'quantity_upper_bound' => [...$optional, 'numeric', 'min:0', 'max:99999999.9999', 'decimal:0,4'],
            $prefix.'parsed_unit_id' => [...$optional, 'integer', Rule::exists('measurement_units', 'id')],
            $prefix.'preparation_note' => [...$optional, 'string', 'max:1000'],
            $prefix.'source_required_label' => [...$optional, 'string', 'max:80'],
            $prefix.'source_notes' => [...$optional, 'string', 'max:2000'],
        ];
    }

    /**
     * Mirrors the PostgreSQL recipe_ingredients_quantity_shape_check constraint
     * so every database driver rejects invented or inconsistent parsed values.
     *
     * @param  array<string, mixed>  $state  The line's resulting attribute values.
     */
    public static function validateQuantityShape(Validator $validator, array $state, string $prefix = ''): void
    {
        $kind = $state['quantity_kind'] ?? 'unparsed';
        $value = $state['quantity_value'] ?? null;
        $upper = $state['quantity_upper_bound'] ?? null;
        $unit = $state['parsed_unit_id'] ?? null;

        if (! is_string($kind) || ! in_array($kind, self::QUANTITY_KINDS, true)) {
            return;
        }

        if ($kind === 'exact') {
            if ($value === null) {
                $validator->errors()->add($prefix.'quantity_value', 'An exact quantity requires a quantity value.');
            }
            if ($upper !== null) {
                $validator->errors()->add($prefix.'quantity_upper_bound', 'An exact quantity cannot have an upper bound.');
            }

            return;
        }

        if ($kind === 'range') {
            if ($value === null) {
                $validator->errors()->add($prefix.'quantity_value', 'A range quantity requires a lower quantity value.');
            }
            if ($upper === null) {
                $validator->errors()->add($prefix.'quantity_upper_bound', 'A range quantity requires an upper bound.');
            }
            if (is_numeric($value) && is_numeric($upper) && (float) $upper < (float) $value) {
                $validator->errors()->add($prefix.'quantity_upper_bound', 'The upper bound must be greater than or equal to the quantity value.');
            }

            return;
        }

        foreach (['quantity_value' => $value, 'quantity_upper_bound' => $upper, 'parsed_unit_id' => $unit] as $field => $fieldValue) {
            if ($fieldValue !== null) {
                $validator->errors()->add(
                    $prefix.$field,
                    "Parsed quantity data is only allowed for exact or range quantities; keep the original wording for '{$kind}' quantities.",
                );
            }
        }
    }
}
