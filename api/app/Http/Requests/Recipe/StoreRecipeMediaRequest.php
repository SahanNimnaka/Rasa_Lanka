<?php

namespace App\Http\Requests\Recipe;

use Illuminate\Foundation\Http\FormRequest;

class StoreRecipeMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'media_type' => ['required', 'in:image,video'],
            'title' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'alt_text' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'provider_reference' => ['nullable', 'string', 'max:255'],
            'external_url' => ['nullable', 'url', 'max:2048'],
            'image' => ['nullable', 'file', 'mimes:jpeg,png,webp,gif', 'max:5120'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $mediaType = $this->input('media_type');
            $hasImage = $this->hasFile('image');
            $hasExternalUrl = $this->filled('external_url');
            $hasProviderReference = $this->filled('provider_reference');

            if ($mediaType === 'image' && ! $hasImage && ! $hasExternalUrl && ! $hasProviderReference) {
                $validator->errors()->add('image', 'An image file, external URL, or provider reference is required for image media.');
            }

            if ($mediaType === 'video' && ! $hasExternalUrl && ! $hasProviderReference) {
                $validator->errors()->add('external_url', 'An external URL or provider reference is required for video media.');
            }

            if ($hasImage && $mediaType !== 'image') {
                $validator->errors()->add('media_type', 'Image uploads require media_type to be "image".');
            }

            if ($hasExternalUrl || $hasProviderReference) {
                $validator->sometimes('image', 'nullable', function () {
                    return true;
                });
            }
        });
    }
}
