<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Catalog\RecipeIndexRequest;
use Illuminate\Validation\Rule;

class AdminRecipeIndexRequest extends RecipeIndexRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'publication_status' => ['sometimes', 'string', Rule::in(['draft', 'published', 'unpublished', 'archived'])],
            'validation_status' => ['sometimes', 'string', Rule::in(['unreviewed', 'in_review', 'validated', 'changes_requested', 'rejected'])],
            'source_recipe_id' => ['sometimes', 'string', 'max:100'],
        ];
    }

    /**
     * @return array<int, string>
     */
    protected function sorts(): array
    {
        return ['name', 'newest', 'updated'];
    }
}
