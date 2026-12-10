<?php

namespace App\Validation;

use App\Models\Recipe;
use App\Models\RecipeInstruction;
use Illuminate\Validation\Rule;

final class RecipeInstructionRules
{
    /**
     * @return array<string, mixed>
     */
    public static function rules(bool $partial, string $prefix = '', ?Recipe $recipe = null, ?RecipeInstruction $instruction = null): array
    {
        $required = $partial ? ['sometimes', 'required'] : ['required'];
        $optional = $partial ? ['sometimes', 'nullable'] : ['nullable'];

        $orderUniqueness = $recipe === null
            ? 'distinct'
            : Rule::unique('recipe_instructions', 'source_order')
                ->where('recipe_id', $recipe->getKey())
                ->ignore($instruction?->getKey());

        return [
            $prefix.'source_order' => [...$required, 'integer', 'between:1,32767', $orderUniqueness],
            $prefix.'source_text' => [...$required, 'string', 'max:20000'],
            $prefix.'display_text' => [...$optional, 'string', 'max:20000'],
        ];
    }
}
