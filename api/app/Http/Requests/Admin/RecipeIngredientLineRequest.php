<?php

namespace App\Http\Requests\Admin;

use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Validation\RecipeIngredientLineRules;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * POST creates a line; PATCH partially updates one. The quantity shape is
 * checked against the line's resulting values.
 */
class RecipeIngredientLineRequest extends FormRequest
{
    private const QUANTITY_FIELDS = ['quantity_kind', 'quantity_value', 'quantity_upper_bound', 'parsed_unit_id'];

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
        return RecipeIngredientLineRules::rules($this->isPartial(), '', $this->recipe(), $this->line());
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

                $submitted = array_intersect_key($validator->getData(), array_flip(self::QUANTITY_FIELDS));
                $state = $this->line() === null
                    ? $submitted
                    : array_merge($this->line()->only(self::QUANTITY_FIELDS), $submitted);

                RecipeIngredientLineRules::validateQuantityShape($validator, $state);
            },
        ];
    }

    private function isPartial(): bool
    {
        return $this->isMethod('PATCH');
    }

    private function recipe(): Recipe
    {
        /** @var Recipe $recipe */
        $recipe = $this->route('recipe');

        return $recipe;
    }

    private function line(): ?RecipeIngredient
    {
        $line = $this->route('ingredient');

        return $line instanceof RecipeIngredient ? $line : null;
    }
}
