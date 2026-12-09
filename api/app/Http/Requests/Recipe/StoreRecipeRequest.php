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
        ];
    }
}
