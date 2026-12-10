<?php

namespace App\Http\Requests\Admin;

use App\Models\Recipe;
use App\Models\RecipeSource;
use App\Validation\RecipeSourceRules;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class RecipeSourceRequest extends FormRequest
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
        return RecipeSourceRules::rules($this->isMethod('PATCH'), '', $this->recipe(), $this->source());
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $source = $this->source();

                if ($source === null || $validator->errors()->isNotEmpty()) {
                    return;
                }

                $fields = RecipeSourceRules::IDENTIFYING_FIELDS;
                RecipeSourceRules::validateIdentity($validator, array_merge(
                    $source->only($fields),
                    array_intersect_key($validator->getData(), array_flip($fields)),
                ));
            },
        ];
    }

    private function recipe(): Recipe
    {
        /** @var Recipe $recipe */
        $recipe = $this->route('recipe');

        return $recipe;
    }

    private function source(): ?RecipeSource
    {
        $source = $this->route('source');

        return $source instanceof RecipeSource ? $source : null;
    }
}
