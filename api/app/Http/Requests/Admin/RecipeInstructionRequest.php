<?php

namespace App\Http\Requests\Admin;

use App\Models\Recipe;
use App\Models\RecipeInstruction;
use App\Validation\RecipeInstructionRules;
use Illuminate\Foundation\Http\FormRequest;

class RecipeInstructionRequest extends FormRequest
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
        /** @var Recipe $recipe */
        $recipe = $this->route('recipe');
        $instruction = $this->route('instruction');

        return RecipeInstructionRules::rules(
            $this->isMethod('PATCH'),
            '',
            $recipe,
            $instruction instanceof RecipeInstruction ? $instruction : null,
        );
    }
}
