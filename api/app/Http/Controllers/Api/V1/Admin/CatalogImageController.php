<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Ingredient;
use App\Models\RecipeCategory;
use App\Support\CatalogImages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CatalogImageController extends Controller
{
    public function storeIngredient(Request $request, Ingredient $ingredient): JsonResponse
    {
        return $this->store($request, 'ingredient', $ingredient->id, $ingredient->canonical_name);
    }

    public function destroyIngredient(Ingredient $ingredient): JsonResponse
    {
        return $this->destroy('ingredient', $ingredient->id, $ingredient->canonical_name);
    }

    public function storeCategory(Request $request, RecipeCategory $category): JsonResponse
    {
        return $this->store($request, 'category', $category->id, $category->name);
    }

    public function destroyCategory(RecipeCategory $category): JsonResponse
    {
        return $this->destroy('category', $category->id, $category->name);
    }

    private function store(Request $request, string $type, int $id, string $name): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
        ]);

        $url = CatalogImages::store($type, $id, $request->file('image'));
        $this->log("{$type}.image_upload", $type, $id, $name);

        return response()->json(['success' => true, 'data' => ['image_url' => $url], 'meta' => ['api_version' => 'v1']], 201);
    }

    private function destroy(string $type, int $id, string $name): JsonResponse
    {
        CatalogImages::delete($type, $id);
        $this->log("{$type}.image_remove", $type, $id, $name);

        return response()->json(['success' => true, 'data' => ['image_url' => null], 'meta' => ['api_version' => 'v1']]);
    }

    private function log(string $action, string $type, int $id, string $name): void
    {
        AdminActivityLog::create([
            'actor_id' => Auth::id(),
            'action' => $action,
            'target_type' => $type,
            'target_id' => (string) $id,
            'context' => ['name' => $name],
        ]);
    }
}
