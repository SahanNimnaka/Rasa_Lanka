<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\Recipe;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Imports the committed export of the project workbook
 * (database/data/recipe_catalogue_v1.json) and checks the public API.
 */
class ImportRecipeCatalogueCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_imports_all_recipes_as_drafts_by_default(): void
    {
        $this->artisan('recipes:import')->assertSuccessful();

        $this->assertSame(47, Recipe::query()->count());
        $this->assertSame(0, Recipe::query()->published()->count());
        $this->assertDatabaseCount('recipe_ingredients', 744);
        $this->assertSame('unreviewed', Recipe::query()->firstOrFail()->validation_status);
    }

    public function test_published_import_is_served_by_the_public_api_with_linked_main_ingredients(): void
    {
        $this->artisan('recipes:import', ['--publish' => true])->assertSuccessful();

        $recipe = Recipe::query()->where('source_recipe_id', 'BRI-001')->firstOrFail();
        $this->assertSame(7, $recipe->instructions()->count());
        $this->assertSame('https://foodcnr.com/sri-lankan-fried-brinjal-curry/', $recipe->sources()->value('source_url'));

        $main = $recipe->ingredients()->where('source_is_main_ingredient', true)->firstOrFail();
        $this->assertSame('Brinjal', $main->ingredient->canonical_name);

        // Every Dhal recipe's main line links to the "Dhal" catalogue ingredient
        // (the name the photo recognition maps "parippu" to).
        $dhal = Ingredient::query()->where('normalized_name', 'dhal')->firstOrFail();
        $this->assertSame(7, $dhal->recipeIngredients()->where('source_is_main_ingredient', true)->count());

        $this->getJson('/api/v1/recipes?per_page=100')->assertOk()->assertJsonCount(47, 'data');
        $this->getJson("/api/v1/recipes/{$recipe->id}")
            ->assertOk()
            ->assertJsonPath('data.name', 'Wambatu Curry – Fried Brinjal with Coconut Milk')
            ->assertJsonCount(17, 'data.ingredients')
            ->assertJsonCount(7, 'data.instructions');
    }

    public function test_running_it_again_updates_instead_of_duplicating(): void
    {
        $this->artisan('recipes:import', ['--publish' => true])->assertSuccessful();
        $ingredients = Ingredient::query()->count();

        $this->artisan('recipes:import')->assertSuccessful();

        $this->assertSame(47, Recipe::query()->count());
        $this->assertSame(47, Recipe::query()->published()->count(), 'Re-import keeps publication status');
        $this->assertDatabaseCount('recipe_ingredients', 744);
        $this->assertSame($ingredients, Ingredient::query()->count());
    }

    public function test_dry_run_writes_nothing(): void
    {
        $this->artisan('recipes:import', ['--dry-run' => true])->assertSuccessful();
        $this->assertSame(0, Recipe::query()->count());
    }
}
