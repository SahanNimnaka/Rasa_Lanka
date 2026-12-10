<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\MeasurementUnit;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * Opt-in PostgreSQL 18 integration checks for the Step 3 API.
 *
 * Runs only when RASALANKA_PG_INTEGRATION=1 and the default connection is
 * pgsql. It never migrates: it uses the existing Step 2 schema through the
 * runtime (non-owner) account, and every test runs inside a transaction that
 * is rolled back, so no rows are left behind. Sequence counters may advance.
 */
class PostgresCatalogIntegrationTest extends TestCase
{
    use DatabaseTransactions;
    use InteractsWithCatalog;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        if (getenv('RASALANKA_PG_INTEGRATION') !== '1' || DB::connection()->getDriverName() !== 'pgsql') {
            $this->markTestSkipped('PostgreSQL integration tests are opt-in (RASALANKA_PG_INTEGRATION=1 with DB_CONNECTION=pgsql).');
        }

        $this->admin = $this->catalogAdmin();
    }

    public function test_recipe_workflow_runs_against_the_postgresql_schema(): void
    {
        $unit = MeasurementUnit::query()->create(['code' => 'pg-it-cup', 'label' => 'cup']);

        $created = $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_recipe_id' => 'PG-IT-001',
            'source_title' => 'PG Integration 100% Polos Curry',
            'source_category_label' => 'Polos',
            'category' => 'jackfruit',
            'preparation_minutes' => 20,
            'preparation_time_basis' => 'source_stated',
            'ingredients' => [
                ['source_order' => 2, 'source_ingredient_name' => 'Salt', 'original_quantity_text' => 'to taste', 'quantity_kind' => 'qualitative'],
                ['source_order' => 1, 'source_ingredient_name' => 'Polos', 'original_quantity_text' => '1/2', 'original_unit_text' => 'cup', 'quantity_kind' => 'exact', 'quantity_value' => '0.5', 'parsed_unit_id' => $unit->id],
                ['source_order' => 3, 'source_ingredient_name' => 'Chillies', 'original_quantity_text' => '2-3', 'quantity_kind' => 'range', 'quantity_value' => 2, 'quantity_upper_bound' => 3],
            ],
            'instructions' => [
                ['source_order' => 2, 'source_text' => 'Simmer.'],
                ['source_order' => 1, 'source_text' => 'Boil the polos.'],
            ],
            'sources' => [['source_id' => 'PG-IT-SRC', 'source_url' => 'https://example.test/polos']],
        ])->assertCreated()
            ->assertJsonPath('data.publication_status', 'draft')
            ->assertJsonPath('data.ingredients.*.source_order', [1, 2, 3])
            ->assertJsonPath('data.ingredients.0.quantity.value', '0.5');

        $recipeId = $created->json('data.id');
        $this->getJson("/api/v1/recipes/{$recipeId}")->assertNotFound();

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/recipes?q=pg%20integration&sort=updated')
            ->assertOk()
            ->assertJsonPath('data.0.id', $recipeId)
            ->assertJsonPath('data.0.ingredients_count', 3)
            ->assertJsonPath('data.0.instructions_count', 2)
            ->assertJsonPath('data.0.sources_count', 1);

        Recipe::query()->whereKey($recipeId)->update(['publication_status' => 'published', 'published_at' => now()]);

        $this->getJson('/api/v1/recipes?q=PG%20INTEGRATION%20100%25&category=jackfruit')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.category.name', 'Jackfruit');

        $this->getJson('/api/v1/recipes?q=PG_Integration')->assertOk()->assertJsonCount(0, 'data');

        $this->getJson("/api/v1/recipes/{$recipeId}")
            ->assertOk()
            ->assertJsonPath('data.ingredients.*.original_quantity_text', ['1/2', 'to taste', '2-3'])
            ->assertJsonPath('data.ingredients.2.quantity.upper_bound', '3')
            ->assertJsonPath('data.instructions.*.text', ['Boil the polos.', 'Simmer.']);

        $this->getJson('/api/v1/categories/jackfruit')->assertOk()->assertJsonPath('data.name', 'Jackfruit');

        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/recipes/{$recipeId}")->assertStatus(409);
        $this->asSessionUser($this->admin)->postJson("/api/v1/admin/recipes/{$recipeId}/archive")
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'archived');
        $this->getJson("/api/v1/recipes/{$recipeId}")->assertNotFound();
    }

    public function test_postgresql_check_constraints_back_up_application_validation(): void
    {
        $recipe = $this->makeRecipe(['source_title' => 'PG constraint fixture']);

        try {
            DB::transaction(fn () => DB::table('recipe_ingredients')->insert([
                'recipe_id' => $recipe->id,
                'source_order' => 1,
                'source_ingredient_name' => 'Salt',
                'quantity_kind' => 'qualitative',
                'quantity_value' => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]));
            $this->fail('PostgreSQL accepted a parsed value on a qualitative quantity.');
        } catch (QueryException $exception) {
            $this->assertSame('23514', $exception->getCode());
        }

        $this->asSessionUser($this->admin)->postJson("/api/v1/admin/recipes/{$recipe->id}/ingredients", [
            'source_order' => 1, 'source_ingredient_name' => 'Salt', 'quantity_kind' => 'qualitative', 'quantity_value' => 1,
        ])->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['quantity_value']]]);
    }

    public function test_ingredient_rules_and_identifier_handling_on_postgresql(): void
    {
        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/ingredients', ['canonical_name' => 'PG Integration Rampe'])
            ->assertCreated();
        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/ingredients', ['canonical_name' => 'pg integration   RAMPE'])
            ->assertUnprocessable();

        $ingredient = Ingredient::query()->where('normalized_name', 'pg integration rampe')->sole();
        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_title' => 'PG ingredient usage', 'source_category_label' => 'Potato', 'category' => 'potato',
            'ingredients' => [['source_order' => 1, 'source_ingredient_name' => 'Rampe', 'ingredient_id' => $ingredient->id]],
        ])->assertCreated();

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/ingredients?q=pg%20integration')
            ->assertOk()
            ->assertJsonPath('data.0.recipe_lines_count', 1);
        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/ingredients/{$ingredient->id}")->assertStatus(409);

        $this->getJson('/api/v1/recipes/abc')->assertNotFound();
        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/recipes/abc')->assertNotFound();
        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/ingredients/1abc')->assertNotFound();
    }
}
