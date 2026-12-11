<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\RecipeCategory;
use App\Support\CatalogImages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = RecipeCategory::query()->withCount('recipes')->orderBy('sort_order')->get();

        return response()->json([
            'success' => true,
            'data' => $categories->map(fn (RecipeCategory $c) => $this->present($c))->values(),
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:recipe_categories,name'],
            'slug' => ['nullable', 'string', 'max:64', 'alpha_dash', 'unique:recipe_categories,slug'],
            'description' => ['nullable', 'string', 'max:2000'],
            'sort_order' => ['nullable', 'integer', 'min:1', 'max:65000', 'unique:recipe_categories,sort_order'],
        ]);

        $slug = $data['slug'] ?? Str::slug($data['name']);
        if ($slug === '' || RecipeCategory::query()->where('slug', $slug)->exists()) {
            throw ValidationException::withMessages(['slug' => ['Choose a different slug; this one is empty or already used.']]);
        }

        $category = DB::transaction(function () use ($data, $slug): RecipeCategory {
            $category = new RecipeCategory;
            $category->forceFill([
                'name' => $data['name'],
                'slug' => $slug,
                'description' => $data['description'] ?? null,
                'sort_order' => $data['sort_order'] ?? ((int) RecipeCategory::query()->max('sort_order') + 1),
            ])->save();
            $this->log('category.create', $category);

            return $category;
        });

        return response()->json([
            'success' => true,
            'data' => $this->present($category->loadCount('recipes')),
            'meta' => ['api_version' => 'v1'],
        ], 201);
    }

    public function update(Request $request, RecipeCategory $category): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:80', Rule::unique('recipe_categories', 'name')->ignore($category->id)],
            'slug' => ['sometimes', 'string', 'max:64', 'alpha_dash', Rule::unique('recipe_categories', 'slug')->ignore($category->id)],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'sort_order' => ['sometimes', 'integer', 'min:1', 'max:65000', Rule::unique('recipe_categories', 'sort_order')->ignore($category->id)],
        ]);

        DB::transaction(function () use ($category, $data): void {
            $category->forceFill($data)->save();
            $this->log('category.update', $category);
        });

        return response()->json([
            'success' => true,
            'data' => $this->present($category->fresh()->loadCount('recipes')),
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function destroy(RecipeCategory $category)
    {
        if ($category->recipes()->exists()) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'conflict', 'message' => 'This category still has recipes. Move or delete them first.'],
                'meta' => ['api_version' => 'v1'],
            ], 409);
        }

        DB::transaction(function () use ($category): void {
            $this->log('category.delete', $category);
            $category->delete();
        });
        CatalogImages::delete('category', $category->id);

        return response()->noContent();
    }

    /**
     * @return array<string, mixed>
     */
    private function present(RecipeCategory $category): array
    {
        return [
            'id' => $category->id,
            'slug' => $category->slug,
            'name' => $category->name,
            'description' => $category->description,
            'sort_order' => $category->sort_order,
            'image_url' => CatalogImages::url('category', $category->id),
            'recipes_count' => $category->recipes_count ?? $category->recipes()->count(),
        ];
    }

    private function log(string $action, RecipeCategory $category): void
    {
        AdminActivityLog::create([
            'actor_id' => Auth::id(),
            'action' => $action,
            'target_type' => 'category',
            'target_id' => (string) $category->id,
            'context' => ['name' => $category->name, 'slug' => $category->slug],
        ]);
    }
}
