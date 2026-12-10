<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Query parameters for recipe listings. Subclasses may extend the sort
 * allow-list; user input is never passed into SQL ordering directly.
 */
class RecipeIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
            'category' => ['sometimes', 'nullable', 'string', Rule::exists('recipe_categories', 'slug')],
            'sort' => ['sometimes', 'string', Rule::in($this->sorts())],
        ];
    }

    /**
     * @return array<int, string>
     */
    protected function sorts(): array
    {
        return ['name', 'newest'];
    }

    public function perPage(): int
    {
        return (int) $this->validated('per_page', 15);
    }
}
