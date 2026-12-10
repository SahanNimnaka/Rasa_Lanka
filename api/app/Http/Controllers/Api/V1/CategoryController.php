<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Catalog\CategoryResource;
use App\Http\Responses\ApiResponse;
use App\Models\RecipeCategory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

/**
 * Read-only access to the six canonical categories stored in the database.
 * Categories cannot be created, renamed or deleted through the API.
 */
class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = RecipeCategory::query()
            ->withCount(['recipes' => fn (Builder $query) => $query->published()])
            ->orderBy('sort_order')
            ->get();

        return ApiResponse::collection(CategoryResource::collection($categories)->resolve());
    }

    public function show(RecipeCategory $category): JsonResponse
    {
        $category->loadCount(['recipes' => fn (Builder $query) => $query->published()]);

        return ApiResponse::item(new CategoryResource($category));
    }
}
