<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecipeManagementStep3Test extends TestCase
{
    use RefreshDatabase;

    private function makeRecipe(array $overrides = []): Recipe
    {
        $cat = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();

        return Recipe::query()->create(array_merge([
            'source_title' => 'Test source title',
            'source_category_label' => 'Brinjal',
            'category_id' => $cat->id,
        ], $overrides));
    }

    public function test_public_can_list_published_recipes_only(): void
    {
        $this->makeRecipe(['publication_status' => 'published']);
        $this->makeRecipe(['publication_status' => 'draft']);
        $res = $this->getJson('/api/v1/recipes');
        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
    }

    public function test_public_cannot_view_draft_recipe(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'draft']);
        $this->getJson("/api/v1/recipes/{$r->id}")->assertStatus(403);
    }

    public function test_public_can_view_published_recipe(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);
        $this->getJson("/api/v1/recipes/{$r->id}")->assertOk();
    }

    public function test_recipe_search_and_category_filter(): void
    {
        $this->makeRecipe(['source_title' => 'Alpha Brinjal', 'publication_status' => 'published']);
        $r2 = $this->makeRecipe(['source_title' => 'Beta Chicken', 'publication_status' => 'published']);
        $chicken = RecipeCategory::query()->where('slug', 'chicken')->firstOrFail();
        $r2->update(['category_id' => $chicken->id, 'source_category_label' => 'Chicken']);

        $res = $this->getJson('/api/v1/recipes?search=Alpha');
        $res->assertOk();
        $this->assertCount(1, $res->json('data'));

        $res = $this->getJson('/api/v1/recipes?category=chicken');
        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
    }

    public function test_pagination(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->makeRecipe(['source_title' => "R{$i}", 'publication_status' => 'published']);
        }
        $res = $this->getJson('/api/v1/recipes?per_page=2');
        $res->assertOk();
        $this->assertCount(2, $res->json('data'));
    }

    public function test_customer_cannot_create_recipe(): void
    {
        $user = User::factory()->create();
        $cat = RecipeCategory::query()->firstOrFail();
        $this->actingAs($user)->postJson('/api/v1/recipes', [
            'source_title' => 'X',
            'source_category_label' => 'Brinjal',
            'category_id' => $cat->id,
        ])->assertStatus(403);
    }

    public function test_admin_can_create_recipe(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);
        $cat = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/recipes', [
                'source_title' => 'New Recipe',
                'source_category_label' => 'Brinjal',
                'category_id' => $cat->id,
            ])
            ->assertStatus(201);
    }

    public function test_invalid_category_rejected(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/recipes', [
                'source_title' => 'X',
                'source_category_label' => 'Brinjal',
                'category_id' => 999999,
            ])->assertStatus(422);
    }

    public function test_nonexistent_recipe_returns_404(): void
    {
        $this->getJson('/api/v1/recipes/999999')->assertStatus(404);
    }

    public function test_archive_then_delete(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);
        $r = $this->makeRecipe();
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->deleteJson("/api/v1/recipes/{$r->id}")
            ->assertOk();
        $r->refresh();
        $this->assertSame('archived', $r->publication_status);
    }

    public function test_ingredient_duplicate_normalized_name_rejected(): void
    {
        Ingredient::query()->create(['canonical_name' => 'Lentils', 'normalized_name' => 'lentils']);
        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/ingredients', [
                'canonical_name' => 'Lentils2',
                'normalized_name' => 'lentils',
            ])->assertStatus(422);
    }

    public function test_customer_cannot_create_ingredient(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/ingredients', [
                'canonical_name' => 'X',
                'normalized_name' => 'x',
            ])->assertStatus(403);
    }

    public function test_categories_list_six(): void
    {
        $res = $this->getJson('/api/v1/categories');
        $res->assertOk();
        $this->assertCount(6, $res->json('data'));
    }
}
