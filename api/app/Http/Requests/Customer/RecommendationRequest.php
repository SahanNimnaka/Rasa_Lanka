<?php

namespace App\Http\Requests\Customer;

use Illuminate\Foundation\Http\FormRequest;

class RecommendationRequest extends FormRequest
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
            'desired_servings' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ];
    }

    public function messages(): array
    {
        return [
            'desired_servings.integer' => 'Desired servings must be a whole number.',
            'desired_servings.min' => 'Desired servings must be at least 1.',
            'desired_servings.max' => 'Desired servings cannot exceed 50.',
        ];
    }
}
