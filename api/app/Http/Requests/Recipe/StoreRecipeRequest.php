<?php

namespace App\Http\Requests\Recipe;

use Illuminate\Foundation\Http\FormRequest;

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
            'validation_status' => ['nullable', 'in:unreviewed,in_review,validated,changes_requested,rejected'],
            'publication_status' => ['nullable', 'in:draft,published,unpublished,archived'],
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
}
