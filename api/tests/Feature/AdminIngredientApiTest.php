<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\RecipeIngredient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

class AdminIngredientApiTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = $this->catalogAdmin();
    }

    public function test_ingredients_are_listed_with_search_status_filter_and_pagination(): void
    {
        foreach (['Coconut milk', 'Coconut oil', 'Curry leaves', 'Garlic'] as $name) {
            Ingredient::query()->create(['canonical_name' => $name, 'normalized_name' => Ingredient::normalizeName($name)]);
        }
        Ingredient::query()->create(['canonical_name' => 'Coconut cream', 'normalized_name' => 'coconut cream', 'status' => 'inactive']);

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/ingredients?q=COCONUT&per_page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.*.canonical_name', ['Coconut cream', 'Coconut milk'])
            ->assertJsonPath('meta.pagination.total', 3)
            ->assertJsonPath('meta.pagination.last_page', 2);

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/ingredients?q=coconut&status=active')
            ->assertOk()
            ->assertJsonPath('data.*.canonical_name', ['Coconut milk', 'Coconut oil']);

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/ingredients?status=deleted')->assertUnprocessable();
    }

    public function test_ingredient_detail_includes_recipe_usage(): void
    {
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Goraka', 'normalized_name' => 'goraka']);
        RecipeIngredient::query()->create([
            'recipe_id' => $this->makeRecipe()->id, 'source_order' => 1,
            'source_ingredient_name' => 'Goraka', 'ingredient_id' => $ingredient->id,
        ]);

        $this->asSessionUser($this->admin)->getJson("/api/v1/admin/ingredients/{$ingredient->id}")
            ->assertOk()
            ->assertJsonPath('data.canonical_name', 'Goraka')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.recipe_lines_count', 1);

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/ingredients/999999')
            ->assertNotFound()
            ->assertJsonPath('error.message', 'The requested resource was not found.');
    }

    public function test_ingredient_is_created_with_a_server_derived_normalized_name(): void
    {
        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/ingredients', [
            'canonical_name' => 'Maldive  Fish',
            'description' => 'Cured tuna',
        ])->assertCreated()
            ->assertJsonPath('data.canonical_name', 'Maldive  Fish')
            ->assertJsonPath('data.normalized_name', 'maldive fish')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.recipe_lines_count', 0);

        $this->assertDatabaseHas('admin_activity_logs', ['action' => 'ingredient.created']);
    }

    public function test_duplicate_ingredient_names_are_rejected_after_normalization(): void
    {
        Ingredient::query()->create(['canonical_name' => 'Curry leaves', 'normalized_name' => 'curry leaves']);

        foreach (['Curry leaves', 'CURRY LEAVES', '  curry   leaves '] as $name) {
            $this->asSessionUser($this->admin)->postJson('/api/v1/admin/ingredients', ['canonical_name' => $name])
                ->assertUnprocessable()
                ->assertJsonPath('error.details.canonical_name.0', 'An ingredient with this name already exists.');
        }

        $this->assertDatabaseCount('ingredients', 1);
    }

    public function test_invalid_ingredient_input_is_rejected(): void
    {
        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/ingredients', [])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['canonical_name']]]);

        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/ingredients', [
            'canonical_name' => str_repeat('a', 256),
            'status' => 'archived',
            'normalized_name' => 'spoofed',
        ])->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['canonical_name', 'status', 'normalized_name']]]);
    }

    public function test_ingredient_update_renames_and_rejects_collisions(): void
    {
        $garlic = Ingredient::query()->create(['canonical_name' => 'Garlic', 'normalized_name' => 'garlic']);
        Ingredient::query()->create(['canonical_name' => 'Ginger', 'normalized_name' => 'ginger']);

        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/ingredients/{$garlic->id}", ['canonical_name' => 'GARLIC'])
            ->assertOk()
            ->assertJsonPath('data.canonical_name', 'GARLIC')
            ->assertJsonPath('data.normalized_name', 'garlic');

        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/ingredients/{$garlic->id}", ['canonical_name' => 'ginger'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['canonical_name']]]);

        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/ingredients/{$garlic->id}", ['status' => 'inactive'])
            ->assertOk()
            ->assertJsonPath('data.status', 'inactive')
            ->assertJsonPath('data.canonical_name', 'GARLIC');
    }

    public function test_unreferenced_ingredient_can_be_deleted(): void
    {
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Rampe', 'normalized_name' => 'rampe']);

        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/ingredients/{$ingredient->id}")->assertOk();

        $this->assertDatabaseMissing('ingredients', ['id' => $ingredient->id]);
        $this->assertDatabaseHas('admin_activity_logs', ['action' => 'ingredient.deleted', 'target_id' => (string) $ingredient->id]);
    }

    public function test_database_constraint_violations_return_a_safe_conflict_envelope(): void
    {
        Ingredient::query()->create(['canonical_name' => 'Salt', 'normalized_name' => 'salt']);

        Route::post('/api/v1/testing/duplicate-ingredient', function () {
            Ingredient::query()->create(['canonical_name' => 'Salt', 'normalized_name' => 'salt']);
        });

        $this->postJson('/api/v1/testing/duplicate-ingredient')
            ->assertStatus(409)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'conflict')
            ->assertJsonPath('error.message', 'The request conflicts with existing related data.')
            ->assertDontSee('normalized_name')
            ->assertDontSee('insert into');
    }

    public function test_ingredient_referenced_by_a_recipe_cannot_be_deleted(): void
    {
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Pandan', 'normalized_name' => 'pandan']);
        RecipeIngredient::query()->create([
            'recipe_id' => $this->makeRecipe()->id, 'source_order' => 1,
            'source_ingredient_name' => 'Rampe', 'ingredient_id' => $ingredient->id,
        ]);

        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/ingredients/{$ingredient->id}")
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'conflict')
            ->assertJsonPath('error.message', 'This ingredient is used by recipe ingredient lines and cannot be deleted. Set its status to inactive instead.');

        $this->assertDatabaseHas('ingredients', ['id' => $ingredient->id]);
    }
}
