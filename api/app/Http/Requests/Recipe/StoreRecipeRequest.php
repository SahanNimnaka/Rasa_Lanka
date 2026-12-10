<?php

namespace App\Http\Requests\Recipe;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator as ValidatorInstance;

class StoreRecipeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'source_title' => ['required', 'string'],
            'source_category_label' => ['required', 'string', 'max:100'],
            'category_id' => ['required', 'integer', 'exists:recipe_categories,id'],
            'display_title' => ['nullable', 'string'],
            'origin_label' => ['nullable', 'string', 'max:100'],
            'source_description' => ['nullable', 'string'],
            'display_description' => ['nullable', 'string'],
            'base_servings' => ['nullable', 'numeric', 'gt:0'],
            'yield_basis' => ['nullable', 'in:unknown,source_stated,assumed,interpreted,conflicting'],
            'validation_status' => ['prohibited'],
            'publication_status' => ['prohibited'],
            'published_at' => ['prohibited'],
            'archived_at' => ['prohibited'],
            'ingredients' => ['nullable', 'array'],
            'ingredients.*.ingredient_id' => ['nullable', 'integer', 'exists:ingredients,id'],
            'ingredients.*.source_order' => ['nullable', 'integer', 'min:1'],
            'ingredients.*.source_ingredient_name' => ['nullable', 'string'],
            'ingredients.*.source_ingredient_category' => ['nullable', 'string'],
            'ingredients.*.source_is_main_ingredient' => ['nullable', 'boolean'],
            'ingredients.*.original_quantity_text' => ['nullable', 'string'],
            'ingredients.*.original_unit_text' => ['nullable', 'string'],
            'ingredients.*.quantity_kind' => ['nullable', 'in:exact,range,qualitative,unspecified,missing,ambiguous,unparsed'],
            'ingredients.*.quantity_value' => ['nullable', 'numeric', 'gte:0'],
            'ingredients.*.quantity_upper_bound' => ['nullable', 'numeric', 'gte:0'],
            'ingredients.*.parsed_unit_id' => ['nullable', 'integer', 'exists:measurement_units,id'],
            'ingredients.*.preparation_note' => ['nullable', 'string'],
            'ingredients.*.source_required_label' => ['nullable', 'string', 'max:80'],
            'ingredients.*.source_notes' => ['nullable', 'string'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (ValidatorInstance $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                foreach (($validator->getData()['ingredients'] ?? []) as $index => $line) {
                    $this->validateQuantityShape($validator, $line, "ingredients.{$index}.");
                }
            },
        ];
    }

    private function validateQuantityShape(ValidatorInstance $validator, array $line, string $prefix): void
    {
        $kind = $line['quantity_kind'] ?? 'unparsed';
        $value = $line['quantity_value'] ?? null;
        $upper = $line['quantity_upper_bound'] ?? null;
        $unit = $line['parsed_unit_id'] ?? null;

        if (! is_string($kind) || ! in_array($kind, ['exact', 'range', 'qualitative', 'unspecified', 'missing', 'ambiguous', 'unparsed'], true)) {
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
