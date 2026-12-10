<?php

namespace App\Http\Requests\Admin;

use App\Validation\RecipeFieldRules;
use App\Validation\RecipeIngredientLineRules;
use App\Validation\RecipeInstructionRules;
use App\Validation\RecipeSourceRules;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Creates a draft recipe, optionally with its ingredient lines, instructions
 * and sources in one atomic request (suitable for reviewed imports).
 */
class StoreRecipeRequest extends FormRequest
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
            ...RecipeFieldRules::rules(false),
            'ingredients' => ['sometimes', 'array', 'max:300'],
            'ingredients.*' => ['array'],
            ...RecipeIngredientLineRules::rules(false, 'ingredients.*.'),
            'instructions' => ['sometimes', 'array', 'max:300'],
            'instructions.*' => ['array'],
            ...RecipeInstructionRules::rules(false, 'instructions.*.'),
            'sources' => ['sometimes', 'array', 'max:50'],
            'sources.*' => ['array'],
            ...RecipeSourceRules::rules(false, 'sources.*.'),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return RecipeFieldRules::messages();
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

                $data = $validator->getData();
                RecipeFieldRules::validateEvidenceBasis($validator, $data);

                foreach ($data['ingredients'] ?? [] as $index => $line) {
                    RecipeIngredientLineRules::validateQuantityShape($validator, $line, "ingredients.{$index}.");
                }
            },
        ];
    }
}
