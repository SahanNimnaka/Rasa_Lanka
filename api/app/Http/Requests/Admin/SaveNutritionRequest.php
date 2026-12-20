<?php

namespace App\Http\Requests\Admin;

use App\Models\NutritionFact;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SaveNutritionRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Route middleware checks ingredients.update or recipes.update.
        return true;
    }

    public function rules(): array
    {
        $perHundredGrams = $this->route('ingredient') !== null;

        $rules = [];
        foreach (NutritionFact::NUTRIENTS as $nutrient) {
            $max = match (true) {
                ! $perHundredGrams => 99999,
                $nutrient === 'energy_kcal' => 1000,
                str_ends_with($nutrient, '_g') => 100,
                default => 99999,
            };
            $rules[$nutrient] = [$nutrient === 'energy_kcal' ? 'required' : 'nullable', 'numeric', 'min:0', "max:{$max}"];
        }

        return [
            ...$rules,
            'food_name' => ['nullable', 'string', 'max:255'],
            'source' => ['nullable', 'string', 'max:255'],
            'confidence' => ['nullable', 'in:high,medium,low'],
            'salt_not_counted' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return ['energy_kcal.required' => 'Enter the energy in kcal.'];
    }

    public function after(): array
    {
        return [function (Validator $validator): void {
            $fat = $this->input('fat_g');
            $saturated = $this->input('saturated_fat_g');
            if (is_numeric($fat) && is_numeric($saturated) && (float) $saturated > (float) $fat) {
                $validator->errors()->add('saturated_fat_g', 'Saturated fat cannot be more than total fat.');
            }
        }];
    }
}
