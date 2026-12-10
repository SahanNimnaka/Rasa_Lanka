<?php

namespace App\Http\Requests\Admin;

use App\Models\Recipe;
use App\Validation\RecipeFieldRules;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Partial update of recipe-level fields. Ingredient lines, instructions and
 * sources are changed through their own nested endpoints.
 */
class UpdateRecipeRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Access is enforced by the route's can:manage-recipes middleware.
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...RecipeFieldRules::rules(true, $this->recipe()),
            'ingredients' => ['prohibited'],
            'instructions' => ['prohibited'],
            'sources' => ['prohibited'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            ...RecipeFieldRules::messages(),
            'ingredients.prohibited' => 'Change ingredient lines through /admin/recipes/{recipe}/ingredients.',
            'instructions.prohibited' => 'Change instructions through /admin/recipes/{recipe}/instructions.',
            'sources.prohibited' => 'Change sources through /admin/recipes/{recipe}/sources.',
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $fields = [...array_keys(RecipeFieldRules::VALUE_BASIS_PAIRS), ...array_values(RecipeFieldRules::VALUE_BASIS_PAIRS)];
                $state = array_merge(
                    $this->recipe()->only($fields),
                    array_intersect_key($validator->getData(), array_flip($fields)),
                );

                RecipeFieldRules::validateEvidenceBasis($validator, $state);
            },
        ];
    }

    private function recipe(): Recipe
    {
        /** @var Recipe $recipe */
        $recipe = $this->route('recipe');

        return $recipe;
    }
}
