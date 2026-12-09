<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\RecipeCategoryResource;
use App\Models\RecipeCategory;

class CategoryController extends Controller
{
    public function index()
    {
        $categories = RecipeCategory::query()->orderBy('sort_order')->get();

        return RecipeCategoryResource::collection($categories);
    }

    public function show(RecipeCategory $category)
    {
        return new RecipeCategoryResource($category);
    }
}
