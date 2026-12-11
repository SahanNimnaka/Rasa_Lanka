<?php

namespace Tests\Feature;

use App\Models\RecipeHistory;
use App\Models\SavedRecipe;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * Regression for saved-recipe and history items missing `category`
 * (whenLoaded() does not resolve a nested 'recipe.category' path), plus the
 * published-only, ownership and pagination guarantees of both lists.
 *
 * Fixtures exist only in the test database and use the six seeded categories;
 * the recipe fields carry placeholder text, not recipe content.
 */
class CustomerRecipeCategoryRegressionTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private const CATEGORY_KEYS = ['id', 'slug', 'name', 'description', 'sort_order', 'image_url'];

    /**
     * @return array<string, array{0: string, 1: class-string, 2: string}>
     */
    public static function lists(): array
    {
        return [
            'saved recipes' => ['/api/v1/saved-recipes', SavedRecipe::class, 'saved_at'],
            'recipe history' => ['/api/v1/recipe-history', RecipeHistory::class, 'viewed_at'],
        ];
    }

    /** @param class-string $model */
    private function link(string $model, int $userId, int $recipeId): void
    {
        $model::query()->create(['user_id' => $userId, 'recipe_id' => $recipeId]);
    }

    /** @param class-string $model */
    #[DataProvider('lists')]
    public function test_list_items_include_the_recipe_category(string $endpoint, string $model, string $timestampKey): void
    {
        $user = $this->customer();
        $parippu = $this->makePublishedRecipe(['category' => 'parippu', 'source_title' => 'Fixture parippu recipe', 'base_servings' => '4.000']);
        $pumpkin = $this->makePublishedRecipe(['category' => 'pumpkin', 'source_title' => 'Fixture pumpkin recipe']);
        $this->link($model, $user->id, $parippu->id);
        $this->link($model, $user->id, $pumpkin->id);

        $response = $this->asSessionUser($user)->getJson($endpoint)->assertOk();

        $items = collect($response->json('data'))->keyBy('id');
        $this->assertCount(2, $items);
        foreach ([[$parippu, 'parippu'], [$pumpkin, 'pumpkin']] as [$recipe, $slug]) {
            $item = $items[$recipe->id];
            $this->assertIsArray($item['category'], "category missing for recipe {$recipe->id}");
            $this->assertSame(self::CATEGORY_KEYS, array_keys($item['category']));
            $this->assertSame($slug, $item['category']['slug']);
            $this->assertSame($this->category($slug)->id, $item['category']['id']);
            $this->assertNotNull($item[$timestampKey]);
        }
        $this->assertSame('4', $items[$parippu->id]['base_servings']);
    }

    /**
     * Mirrors the customer app's category filter, which compares `category.slug`.
     *
     * @param  class-string  $model
     */
    #[DataProvider('lists')]
    public function test_items_can_be_filtered_by_category_slug_as_the_frontend_does(string $endpoint, string $model, string $timestampKey): void
    {
        $user = $this->customer();
        foreach (['brinjal', 'chicken', 'jackfruit', 'parippu', 'potato', 'pumpkin'] as $slug) {
            $this->link($model, $user->id, $this->makePublishedRecipe(['category' => $slug, 'source_title' => "Fixture {$slug}"])->id);
        }

        $items = collect($this->asSessionUser($user)->getJson($endpoint)->assertOk()->json('data'));

        foreach (['brinjal', 'chicken', 'jackfruit', 'parippu', 'potato', 'pumpkin'] as $slug) {
            $matching = $items->filter(fn (array $item) => ($item['category']['slug'] ?? null) === $slug);
            $this->assertCount(1, $matching, "filter '{$slug}'");
            $this->assertSame("Fixture {$slug}", $matching->first()['name']);
        }
    }

    public function test_store_responses_include_the_category(): void
    {
        $user = $this->customer();
        $recipe = $this->makePublishedRecipe(['category' => 'jackfruit']);

        $this->asSessionUser($user)->postJson('/api/v1/saved-recipes', ['recipe_id' => $recipe->id])
            ->assertCreated()
            ->assertJsonPath('data.category.slug', 'jackfruit');

        $this->asSessionUser($user)->postJson('/api/v1/recipe-history', ['recipe_id' => $recipe->id])
            ->assertCreated()
            ->assertJsonPath('data.category.slug', 'jackfruit');
    }

    /** @param class-string $model */
    #[DataProvider('lists')]
    public function test_lists_hide_recipes_that_were_unpublished_or_archived(string $endpoint, string $model, string $timestampKey): void
    {
        $user = $this->customer();
        $visible = $this->makePublishedRecipe(['source_title' => 'Still published']);
        $unpublished = $this->makePublishedRecipe(['source_title' => 'Later unpublished']);
        $archived = $this->makePublishedRecipe(['source_title' => 'Later archived']);
        foreach ([$visible, $unpublished, $archived] as $recipe) {
            $this->link($model, $user->id, $recipe->id);
        }
        $unpublished->forceFill(['publication_status' => 'draft'])->save();
        $archived->forceFill(['archived_at' => now()])->save();

        $response = $this->asSessionUser($user)->getJson($endpoint)->assertOk();

        $this->assertSame([$visible->id], array_column($response->json('data'), 'id'));
        $response->assertJsonPath('meta.pagination.total', 1);
        // The customer's rows are kept, not deleted.
        $this->assertSame(3, $model::query()->where('user_id', $user->id)->count());
    }

    /** @param class-string $model */
    #[DataProvider('lists')]
    public function test_lists_are_paginated_and_owner_scoped(string $endpoint, string $model, string $timestampKey): void
    {
        $user = $this->customer();
        $other = $this->customer();
        for ($i = 1; $i <= 17; $i++) {
            $this->link($model, $user->id, $this->makePublishedRecipe(['source_title' => "Fixture {$i}"])->id);
        }
        $this->link($model, $other->id, $this->makePublishedRecipe(['source_title' => 'Other customer'])->id);

        $first = $this->asSessionUser($user)->getJson($endpoint)->assertOk();
        $second = $this->asSessionUser($user)->getJson($endpoint.'?page=2')->assertOk();

        $first->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.pagination.total', 17)
            ->assertJsonPath('meta.pagination.current_page', 1);
        $second->assertJsonCount(2, 'data');
        $names = collect([...$first->json('data'), ...$second->json('data')])->pluck('name');
        $this->assertNotContains('Other customer', $names);
        $this->assertCount(17, $names->unique());
    }

    /** @param class-string $model */
    #[DataProvider('lists')]
    public function test_category_is_eager_loaded_without_per_item_queries(string $endpoint, string $model, string $timestampKey): void
    {
        $user = $this->customer();
        $slugs = ['brinjal', 'chicken', 'jackfruit', 'parippu', 'potato', 'pumpkin'];
        $this->link($model, $user->id, $this->makePublishedRecipe(['category' => 'brinjal'])->id);

        DB::enableQueryLog();
        DB::flushQueryLog();
        $this->asSessionUser($user)->getJson($endpoint)->assertOk();
        $baseline = count(DB::getQueryLog());

        foreach ($slugs as $slug) {
            $this->link($model, $user->id, $this->makePublishedRecipe(['category' => $slug])->id);
        }
        DB::flushQueryLog();
        $this->asSessionUser($user)->getJson($endpoint)->assertOk()->assertJsonCount(7, 'data');
        $withMore = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertSame($baseline, $withMore, 'Query count grew with the number of items (N+1).');
    }
}
