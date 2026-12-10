<?php

namespace App\Http\Requests\Admin;

use App\Models\Ingredient;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * POST creates a canonical ingredient; PATCH partially updates one. Names are
 * compared after case/whitespace normalization to prevent duplicates.
 */
class IngredientRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Access is enforced by the route's can:manage-ingredients middleware.
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $partial = $this->isMethod('PATCH');
        $current = $this->route('ingredient');
        $ignoreId = $current instanceof Ingredient ? $current->getKey() : null;

        return [
            'canonical_name' => [
                ...($partial ? ['sometimes', 'required'] : ['required']),
                'string',
                'max:255',
                function (string $attribute, mixed $value, Closure $fail) use ($ignoreId): void {
                    if (! is_string($value)) {
                        return;
                    }

                    $duplicate = Ingredient::query()
                        ->where('normalized_name', Ingredient::normalizeName($value))
                        ->when($ignoreId !== null, fn ($query) => $query->whereKeyNot($ignoreId))
                        ->exists();

                    if ($duplicate) {
                        $fail('An ingredient with this name already exists.');
                    }
                },
            ],
            'normalized_name' => ['prohibited'],
            'description' => [...($partial ? ['sometimes', 'nullable'] : ['nullable']), 'string', 'max:2000'],
            'status' => ['sometimes', 'string', Rule::in(['active', 'inactive'])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'normalized_name.prohibited' => 'The normalized name is derived by the server from canonical_name.',
        ];
    }
}
