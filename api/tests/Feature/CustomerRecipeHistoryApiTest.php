<?php

namespace Tests\Feature;

use App\Models\RecipeHistory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

class CustomerRecipeHistoryApiTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    public function test_customer_can_record_a_recipe_view(): void
    {
        $user = $this->customer();
        $recipe = $this->makePublishedRecipe();

        $this->asSessionUser($user)
            ->postJson('/api/v1/recipe-history', ['recipe_id' => $recipe->id])
            ->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $recipe->id)
            ->assertJsonPath('data.name', $recipe->source_title)
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertDatabaseHas('recipe_histories', [
            'user_id' => $user->id,
            'recipe_id' => $recipe->id,
        ]);
    }

    public function test_customer_cannot_record_a_view_for_an_unpublished_recipe(): void
    {
        $user = $this->customer();
        $recipe = $this->makeRecipe(['publication_status' => 'draft']);

        $this->asSessionUser($user)
            ->postJson('/api/v1/recipe-history', ['recipe_id' => $recipe->id])
            ->assertNotFound();
    }

    public function test_recording_a_view_updates_the_viewed_at_timestamp(): void
    {
        $user = $this->customer();
        $recipe = $this->makePublishedRecipe();

        $this->asSessionUser($user)
            ->postJson('/api/v1/recipe-history', ['recipe_id' => $recipe->id])
            ->assertCreated();

        usleep(1_100_000); // Ensure a different timestamp

        $entry = RecipeHistory::query()->where('user_id', $user->id)->where('recipe_id', $recipe->id)->firstOrFail();
        $firstViewedAt = $entry->viewed_at;

        $this->asSessionUser($user)
            ->postJson('/api/v1/recipe-history', ['recipe_id' => $recipe->id])
            ->assertCreated();

        $entry->refresh();
        $this->assertTrue($entry->viewed_at->gt($firstViewedAt));
        $this->assertDatabaseCount('recipe_histories', 1);
    }

    public function test_customer_can_list_recipe_history(): void
    {
        $user = $this->customer();
        $recipe1 = $this->makePublishedRecipe(['source_title' => 'Recipe one']);
        $recipe2 = $this->makePublishedRecipe(['source_title' => 'Recipe two']);

        RecipeHistory::query()->create(['user_id' => $user->id, 'recipe_id' => $recipe1->id, 'viewed_at' => now()->subHour()]);
        RecipeHistory::query()->create(['user_id' => $user->id, 'recipe_id' => $recipe2->id, 'viewed_at' => now()]);

        $this->asSessionUser($user)
            ->getJson('/api/v1/recipe-history')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', 'Recipe two')
            ->assertJsonPath('data.1.name', 'Recipe one')
            ->assertJsonPath('meta.pagination.total', 2)
            ->assertJsonPath('meta.api_version', 'v1');
    }

    public function test_customer_only_sees_own_recipe_history(): void
    {
        $user = $this->customer();
        $otherUser = $this->customer();
        $recipe = $this->makePublishedRecipe();

        RecipeHistory::query()->create(['user_id' => $user->id, 'recipe_id' => $recipe->id, 'viewed_at' => now()]);
        RecipeHistory::query()->create(['user_id' => $otherUser->id, 'recipe_id' => $recipe->id, 'viewed_at' => now()]);

        $this->asSessionUser($user)
            ->getJson('/api/v1/recipe-history')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_customer_can_clear_recipe_history(): void
    {
        $user = $this->customer();
        $recipe = $this->makePublishedRecipe();

        RecipeHistory::query()->create(['user_id' => $user->id, 'recipe_id' => $recipe->id, 'viewed_at' => now()]);

        $this->asSessionUser($user)
            ->deleteJson('/api/v1/recipe-history')
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('recipe_histories', [
            'user_id' => $user->id,
            'recipe_id' => $recipe->id,
        ]);
    }

    public function test_recipe_history_requires_authentication(): void
    {
        $this->getJson('/api/v1/recipe-history')->assertUnauthorized();
        $this->postJson('/api/v1/recipe-history', ['recipe_id' => 1])->assertUnauthorized();
        $this->deleteJson('/api/v1/recipe-history')->assertUnauthorized();
    }

    public function test_record_recipe_view_rejects_missing_or_invalid_recipe_id(): void
    {
        $user = $this->customer();

        $this->asSessionUser($user)
            ->postJson('/api/v1/recipe-history', [])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['recipe_id']]]);

        $this->asSessionUser($user)
            ->postJson('/api/v1/recipe-history', ['recipe_id' => 'not-a-number'])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed');
    }
}
