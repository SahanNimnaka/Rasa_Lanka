<?php

namespace Tests\Feature;

use App\Models\SavedRecipe;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

class CustomerSavedRecipeApiTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    public function test_customer_can_save_a_published_recipe(): void
    {
        $user = $this->customer();
        $recipe = $this->makePublishedRecipe();

        $this->asSessionUser($user)
            ->postJson('/api/v1/saved-recipes', ['recipe_id' => $recipe->id])
            ->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $recipe->id)
            ->assertJsonPath('data.name', $recipe->source_title)
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertDatabaseHas('saved_recipes', [
            'user_id' => $user->id,
            'recipe_id' => $recipe->id,
        ]);
    }

    public function test_customer_cannot_save_an_unpublished_recipe(): void
    {
        $user = $this->customer();
        $recipe = $this->makeRecipe(['publication_status' => 'draft']);

        $this->asSessionUser($user)
            ->postJson('/api/v1/saved-recipes', ['recipe_id' => $recipe->id])
            ->assertNotFound();
    }

    public function test_customer_cannot_save_a_nonexistent_recipe(): void
    {
        $user = $this->customer();

        $this->asSessionUser($user)
            ->postJson('/api/v1/saved-recipes', ['recipe_id' => 999999])
            ->assertUnprocessable();
    }

    public function test_saving_an_already_saved_recipe_is_idempotent(): void
    {
        $user = $this->customer();
        $recipe = $this->makePublishedRecipe();

        $this->asSessionUser($user)
            ->postJson('/api/v1/saved-recipes', ['recipe_id' => $recipe->id])
            ->assertCreated();

        $this->asSessionUser($user)
            ->postJson('/api/v1/saved-recipes', ['recipe_id' => $recipe->id])
            ->assertCreated();

        $this->assertDatabaseCount('saved_recipes', 1);
    }

    public function test_customer_can_list_saved_recipes(): void
    {
        $user = $this->customer();
        $recipe1 = $this->makePublishedRecipe(['source_title' => 'Recipe one']);
        $recipe2 = $this->makePublishedRecipe(['source_title' => 'Recipe two']);

        SavedRecipe::query()->create(['user_id' => $user->id, 'recipe_id' => $recipe1->id]);
        usleep(1_100_000);
        SavedRecipe::query()->create(['user_id' => $user->id, 'recipe_id' => $recipe2->id]);

        $this->asSessionUser($user)
            ->getJson('/api/v1/saved-recipes')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', 'Recipe two')
            ->assertJsonPath('data.1.name', 'Recipe one')
            ->assertJsonPath('meta.pagination.total', 2)
            ->assertJsonPath('meta.api_version', 'v1');
    }

    public function test_customer_only_sees_own_saved_recipes(): void
    {
        $user = $this->customer();
        $otherUser = $this->customer();
        $recipe = $this->makePublishedRecipe();

        SavedRecipe::query()->create(['user_id' => $user->id, 'recipe_id' => $recipe->id]);
        SavedRecipe::query()->create(['user_id' => $otherUser->id, 'recipe_id' => $recipe->id]);

        $this->asSessionUser($user)
            ->getJson('/api/v1/saved-recipes')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_customer_can_unsave_a_recipe(): void
    {
        $user = $this->customer();
        $recipe = $this->makePublishedRecipe();

        SavedRecipe::query()->create(['user_id' => $user->id, 'recipe_id' => $recipe->id]);

        $this->asSessionUser($user)
            ->deleteJson("/api/v1/saved-recipes/{$recipe->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('saved_recipes', [
            'user_id' => $user->id,
            'recipe_id' => $recipe->id,
        ]);
    }

    public function test_customer_cannot_unsave_another_customers_recipe(): void
    {
        $user = $this->customer();
        $otherUser = $this->customer();
        $recipe = $this->makePublishedRecipe();

        SavedRecipe::query()->create(['user_id' => $otherUser->id, 'recipe_id' => $recipe->id]);

        $this->asSessionUser($user)
            ->deleteJson("/api/v1/saved-recipes/{$recipe->id}")
            ->assertOk();

        $this->assertDatabaseHas('saved_recipes', [
            'user_id' => $otherUser->id,
            'recipe_id' => $recipe->id,
        ]);
    }

    public function test_saved_recipes_require_authentication(): void
    {
        $this->getJson('/api/v1/saved-recipes')->assertUnauthorized();
        $this->postJson('/api/v1/saved-recipes', ['recipe_id' => 1])->assertUnauthorized();
        $this->deleteJson('/api/v1/saved-recipes/1')->assertUnauthorized();
    }

    public function test_save_recipe_rejects_missing_or_invalid_recipe_id(): void
    {
        $user = $this->customer();

        $this->asSessionUser($user)
            ->postJson('/api/v1/saved-recipes', [])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['recipe_id']]]);

        $this->asSessionUser($user)
            ->postJson('/api/v1/saved-recipes', ['recipe_id' => 'not-a-number'])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed');
    }
}
