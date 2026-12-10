<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\MeasurementUnit;
use App\Models\Recipe;
use App\Models\RecipeIngredient;
use App\Models\RecipeInstruction;
use App\Models\RecipeSource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

class AdminRecipeRelationshipApiTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private User $admin;

    private Recipe $recipe;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = $this->catalogAdmin();
        $this->recipe = $this->makeRecipe(['source_title' => 'Brinjal moju']);
    }

    public function test_ingredient_line_links_canonical_ingredient_and_measurement_unit(): void
    {
        $unit = MeasurementUnit::query()->create(['code' => 'tbsp', 'label' => 'tablespoon', 'symbol' => 'tbsp', 'dimension' => 'volume']);
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Vinegar', 'normalized_name' => 'vinegar']);

        $this->asSessionUser($this->admin)->postJson("/api/v1/admin/recipes/{$this->recipe->id}/ingredients", [
            'source_order' => 1,
            'source_line_id' => 'BRI-001-ING-01',
            'source_ingredient_name' => 'Vinegar',
            'ingredient_id' => $ingredient->id,
            'original_quantity_text' => '2',
            'original_unit_text' => 'tablespoons',
            'quantity_kind' => 'exact',
            'quantity_value' => '2',
            'parsed_unit_id' => $unit->id,
            'source_is_main_ingredient' => false,
        ])->assertCreated()
            ->assertJsonPath('data.recipe_id', $this->recipe->id)
            ->assertJsonPath('data.source_line_id', 'BRI-001-ING-01')
            ->assertJsonPath('data.ingredient.name', 'Vinegar')
            ->assertJsonPath('data.original_unit_text', 'tablespoons')
            ->assertJsonPath('data.quantity.value', '2')
            ->assertJsonPath('data.quantity.unit.symbol', 'tbsp')
            ->assertJsonPath('data.source_is_main_ingredient', false);

        $this->assertSame($ingredient->id, RecipeIngredient::query()->sole()->ingredient->id);
        $this->assertSame('tbsp', RecipeIngredient::query()->sole()->parsedUnit->code);
    }

    public function test_measurement_units_are_listed_for_parsed_quantities(): void
    {
        MeasurementUnit::query()->create(['code' => 'tsp', 'label' => 'teaspoon']);
        MeasurementUnit::query()->create(['code' => 'cup', 'label' => 'cup']);

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/measurement-units')
            ->assertOk()
            ->assertJsonPath('data.*.code', ['cup', 'tsp']);
    }

    public function test_ingredient_line_order_must_be_unique_within_the_recipe(): void
    {
        RecipeIngredient::query()->create(['recipe_id' => $this->recipe->id, 'source_order' => 1, 'source_ingredient_name' => 'Salt']);
        $other = $this->makeRecipe();
        RecipeIngredient::query()->create(['recipe_id' => $other->id, 'source_order' => 2, 'source_ingredient_name' => 'Salt']);

        $this->asSessionUser($this->admin)->postJson("/api/v1/admin/recipes/{$this->recipe->id}/ingredients", [
            'source_order' => 1, 'source_ingredient_name' => 'Pepper',
        ])->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_order']]]);

        $this->asSessionUser($this->admin)->postJson("/api/v1/admin/recipes/{$this->recipe->id}/ingredients", [
            'source_order' => 2, 'source_ingredient_name' => 'Pepper', 'original_quantity_text' => 'a pinch',
        ])->assertCreated()->assertJsonPath('data.quantity.kind', 'unparsed');
    }

    public function test_ingredient_line_update_validates_the_resulting_quantity_shape(): void
    {
        $line = RecipeIngredient::query()->create([
            'recipe_id' => $this->recipe->id, 'source_order' => 1, 'source_ingredient_name' => 'Rice',
            'original_quantity_text' => '2 cups', 'quantity_kind' => 'unparsed',
        ]);
        $url = "/api/v1/admin/recipes/{$this->recipe->id}/ingredients/{$line->id}";

        $this->asSessionUser($this->admin)->patchJson($url, ['quantity_kind' => 'exact'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['quantity_value']]]);

        $this->asSessionUser($this->admin)->patchJson($url, ['quantity_kind' => 'exact', 'quantity_value' => 2])
            ->assertOk()
            ->assertJsonPath('data.quantity.kind', 'exact')
            ->assertJsonPath('data.original_quantity_text', '2 cups');

        $this->asSessionUser($this->admin)->patchJson($url, ['quantity_upper_bound' => 3])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['quantity_upper_bound']]]);

        $this->asSessionUser($this->admin)->patchJson($url, ['quantity_value' => -1])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['quantity_value']]]);

        $this->assertSame('2.0000', $line->refresh()->quantity_value);
    }

    public function test_ingredient_line_can_be_deleted(): void
    {
        $line = RecipeIngredient::query()->create(['recipe_id' => $this->recipe->id, 'source_order' => 1, 'source_ingredient_name' => 'Salt']);

        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/recipes/{$this->recipe->id}/ingredients/{$line->id}")
            ->assertOk();

        $this->assertDatabaseMissing('recipe_ingredients', ['id' => $line->id]);
    }

    public function test_child_records_are_scoped_to_their_recipe(): void
    {
        $other = $this->makeRecipe();
        $line = RecipeIngredient::query()->create(['recipe_id' => $other->id, 'source_order' => 1, 'source_ingredient_name' => 'Salt']);
        $step = RecipeInstruction::query()->create(['recipe_id' => $other->id, 'source_order' => 1, 'source_text' => 'Mix.']);
        $source = RecipeSource::query()->create(['recipe_id' => $other->id, 'source_title' => 'Other']);

        $base = "/api/v1/admin/recipes/{$this->recipe->id}";
        $this->asSessionUser($this->admin)->deleteJson("{$base}/ingredients/{$line->id}")->assertNotFound();
        $this->asSessionUser($this->admin)->patchJson("{$base}/instructions/{$step->id}", ['source_text' => 'Hijack'])->assertNotFound();
        $this->asSessionUser($this->admin)->patchJson("{$base}/sources/{$source->id}", ['source_title' => 'Hijack'])->assertNotFound();

        $this->assertDatabaseHas('recipe_ingredients', ['id' => $line->id]);
        $this->assertSame('Mix.', $step->refresh()->source_text);
        $this->assertSame('Other', $source->refresh()->source_title);
    }

    public function test_instructions_are_returned_in_source_order_and_can_be_edited(): void
    {
        $base = "/api/v1/admin/recipes/{$this->recipe->id}/instructions";

        $this->asSessionUser($this->admin)->postJson($base, ['source_order' => 3, 'source_text' => 'Serve.'])->assertCreated();
        $this->asSessionUser($this->admin)->postJson($base, ['source_order' => 1, 'source_text' => 'Fry the brinjal.'])->assertCreated();
        $second = $this->asSessionUser($this->admin)->postJson($base, ['source_order' => 2, 'source_text' => 'Add vinegar.'])
            ->assertCreated()
            ->json('data.id');

        $this->asSessionUser($this->admin)->getJson($base)
            ->assertOk()
            ->assertJsonPath('data.*.source_order', [1, 2, 3])
            ->assertJsonPath('data.*.source_text', ['Fry the brinjal.', 'Add vinegar.', 'Serve.']);

        $this->asSessionUser($this->admin)->patchJson("{$base}/{$second}", ['display_text' => 'Add the vinegar and sugar.'])
            ->assertOk()
            ->assertJsonPath('data.source_text', 'Add vinegar.')
            ->assertJsonPath('data.display_text', 'Add the vinegar and sugar.');

        $this->asSessionUser($this->admin)->postJson($base, ['source_order' => 2, 'source_text' => 'Duplicate step.'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_order']]]);

        $this->asSessionUser($this->admin)->postJson($base, ['source_order' => 0, 'source_text' => 'Zero.'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_order']]]);

        $this->asSessionUser($this->admin)->deleteJson("{$base}/{$second}")->assertOk();
        $this->assertSame([1, 3], RecipeInstruction::query()->orderBy('source_order')->pluck('source_order')->all());
    }

    public function test_sources_preserve_urls_and_attribution(): void
    {
        $base = "/api/v1/admin/recipes/{$this->recipe->id}/sources";

        $this->asSessionUser($this->admin)->postJson($base, [
            'source_id' => 'SRC-BRI-001',
            'source_title' => 'Grandmother’s Brinjal Moju',
            'source_url' => 'https://example.test/recipes/brinjal-moju?utm_source=sheet#method',
            'source_workbook' => 'Sri_Lankan_Recipes_Master_Final.xlsx',
            'source_sheet' => 'All_Recipes_ML_Dataset',
            'source_row' => 14,
            'source_reference' => 'Workbook row 14',
            'verified_at' => '2026-12-08T10:00:00Z',
        ])->assertCreated()
            ->assertJsonPath('data.source_url', 'https://example.test/recipes/brinjal-moju?utm_source=sheet#method')
            ->assertJsonPath('data.source_title', 'Grandmother’s Brinjal Moju')
            ->assertJsonPath('data.source_row', 14)
            ->assertJsonPath('data.rights_status', 'unreviewed');

        $this->asSessionUser($this->admin)->getJson($base)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.source_id', 'SRC-BRI-001');
    }

    public function test_source_validation_rejects_unsafe_urls_empty_sources_and_duplicates(): void
    {
        $base = "/api/v1/admin/recipes/{$this->recipe->id}/sources";

        $this->asSessionUser($this->admin)->postJson($base, ['source_url' => 'javascript:alert(1)'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_url']]]);

        $this->asSessionUser($this->admin)->postJson($base, ['source_url' => 'not a url'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_url']]]);

        $this->asSessionUser($this->admin)->postJson($base, ['source_workbook' => 'Master.xlsx'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_title']]]);

        $this->asSessionUser($this->admin)->postJson($base, ['source_id' => 'SRC-1'])->assertCreated();
        $this->asSessionUser($this->admin)->postJson($base, ['source_id' => 'SRC-1'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_id']]]);

        $this->assertDatabaseCount('recipe_sources', 1);
    }

    public function test_source_updates_cannot_erase_all_identifying_information(): void
    {
        $source = RecipeSource::query()->create(['recipe_id' => $this->recipe->id, 'source_title' => 'Original page']);
        $url = "/api/v1/admin/recipes/{$this->recipe->id}/sources/{$source->id}";

        $this->asSessionUser($this->admin)->patchJson($url, ['source_title' => null])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_title']]]);

        $this->asSessionUser($this->admin)->patchJson($url, ['source_url' => 'https://example.test/a', 'rights_status' => 'approved'])
            ->assertOk()
            ->assertJsonPath('data.source_title', 'Original page')
            ->assertJsonPath('data.rights_status', 'approved');

        $this->asSessionUser($this->admin)->patchJson($url, ['rights_status' => 'public-domain'])
            ->assertUnprocessable();
    }

    public function test_sources_have_no_delete_operation(): void
    {
        $source = RecipeSource::query()->create(['recipe_id' => $this->recipe->id, 'source_title' => 'Keep me']);

        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/recipes/{$this->recipe->id}/sources/{$source->id}")
            ->assertMethodNotAllowed();

        $this->assertDatabaseHas('recipe_sources', ['id' => $source->id]);
    }
}
