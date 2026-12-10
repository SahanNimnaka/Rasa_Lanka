<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

class CategoryApiTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    public function test_categories_list_the_six_canonical_categories_in_approved_order(): void
    {
        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.api_version', 'v1')
            ->assertJsonCount(6, 'data')
            ->assertJsonPath('data.*.name', ['Brinjal', 'Chicken', 'Jackfruit', 'Parippu', 'Potato', 'Pumpkin'])
            ->assertJsonPath('data.*.slug', ['brinjal', 'chicken', 'jackfruit', 'parippu', 'potato', 'pumpkin'])
            ->assertJsonPath('data.*.display_order', [1, 2, 3, 4, 5, 6]);
    }

    public function test_category_recipe_counts_include_only_published_recipes(): void
    {
        $this->makePublishedRecipe(['category' => 'jackfruit', 'source_title' => 'Polos curry', 'source_category_label' => 'Polos']);
        $this->makePublishedRecipe(['category' => 'jackfruit', 'source_title' => 'Jack curry', 'source_category_label' => 'Jack']);
        $this->makeRecipe(['category' => 'jackfruit', 'source_title' => 'Draft jackfruit']);

        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonPath('data.2.slug', 'jackfruit')
            ->assertJsonPath('data.2.recipes_count', 2)
            ->assertJsonPath('data.0.recipes_count', 0);
    }

    public function test_category_detail_is_retrieved_by_slug(): void
    {
        $this->makePublishedRecipe(['category' => 'parippu', 'source_category_label' => 'Dhal']);

        $this->getJson('/api/v1/categories/parippu')
            ->assertOk()
            ->assertJsonPath('data.name', 'Parippu')
            ->assertJsonPath('data.display_order', 4)
            ->assertJsonPath('data.recipes_count', 1);
    }

    public function test_unknown_category_returns_a_safe_not_found_envelope(): void
    {
        $this->getJson('/api/v1/categories/dhal')
            ->assertNotFound()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'not_found')
            ->assertJsonPath('error.message', 'The requested resource was not found.')
            ->assertDontSee('RecipeCategory');
    }

    public function test_categories_cannot_be_created_renamed_or_deleted_through_the_api(): void
    {
        $admin = $this->catalogAdmin();

        $this->asSessionUser($admin)->postJson('/api/v1/categories', ['name' => 'Dhal'])->assertMethodNotAllowed();
        $this->asSessionUser($admin)->patchJson('/api/v1/categories/brinjal', ['name' => 'Eggplant'])->assertMethodNotAllowed();
        $this->asSessionUser($admin)->deleteJson('/api/v1/categories/brinjal')->assertMethodNotAllowed();

        $this->assertDatabaseCount('recipe_categories', 6);
        $this->assertDatabaseHas('recipe_categories', ['slug' => 'brinjal', 'name' => 'Brinjal']);
    }
}
