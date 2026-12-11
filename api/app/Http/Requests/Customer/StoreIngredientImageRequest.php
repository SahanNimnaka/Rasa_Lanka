<?php

namespace App\Http\Requests\Customer;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreIngredientImageRequest extends FormRequest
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
            'image' => [
                'required',
                'file',
                Rule::mimes('jpeg', 'png'),
                'max:5120',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'image.required' => 'An image file is required.',
            'image.file' => 'The upload must be a valid image file.',
            'image.mimes' => 'Only JPG and PNG images are supported.',
            'image.max' => 'Choose an image smaller than 5 MB.',
        ];
    }
}
