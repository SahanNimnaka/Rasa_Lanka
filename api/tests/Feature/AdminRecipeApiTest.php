<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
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

class AdminRecipeApiTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = $this->catalogAdmin();
    }

    public function test_admin_creates_a_draft_recipe_with_relationships_in_one_request(): void
    {
        $cup = MeasurementUnit::query()->create(['code' => 'cup', 'label' => 'cup', 'dimension' => 'volume']);
        $lentils = Ingredient::query()->create(['canonical_name' => 'Red lentils', 'normalized_name' => 'red lentils']);

        $response = $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_recipe_id' => 'DHA-001',
            'source_title' => 'Parippu Curry',
            'source_category_label' => 'Dhal',
            'category' => 'parippu',
            'source_yield_text' => 'Serves 4',
            'ingredients' => [
                [
                    'source_order' => 1, 'source_ingredient_name' => 'Masoor dhal', 'ingredient_id' => $lentils->id,
                    'original_quantity_text' => '1/2 cup', 'original_unit_text' => 'cup',
                    'quantity_kind' => 'exact', 'quantity_value' => 0.5, 'parsed_unit_id' => $cup->id,
                ],
                ['source_order' => 2, 'source_ingredient_name' => 'Salt', 'original_quantity_text' => 'to taste', 'quantity_kind' => 'qualitative'],
                ['source_order' => 3, 'source_ingredient_name' => 'Chilli powder', 'original_quantity_text' => 'a little'],
                ['source_order' => 4, 'source_ingredient_name' => 'Water', 'original_quantity_text' => 'as required', 'quantity_kind' => 'unspecified'],
                [
                    'source_order' => 5, 'source_ingredient_name' => 'Green chillies', 'original_quantity_text' => '1-2',
                    'quantity_kind' => 'range', 'quantity_value' => 1, 'quantity_upper_bound' => 2,
                ],
            ],
            'instructions' => [
                ['source_order' => 2, 'source_text' => 'Add coconut milk and simmer.'],
                ['source_order' => 1, 'source_text' => 'Wash the dhal.'],
            ],
            'sources' => [
                ['source_id' => 'SRC-DHA-001', 'source_title' => 'Original page', 'source_url' => 'https://example.test/parippu?ref=1&x=2'],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.source_recipe_id', 'DHA-001')
            ->assertJsonPath('data.source_category_label', 'Dhal')
            ->assertJsonPath('data.category.slug', 'parippu')
            ->assertJsonPath('data.publication_status', 'draft')
            ->assertJsonPath('data.validation_status', 'unreviewed')
            ->assertJsonPath('data.yield_basis', 'unknown')
            ->assertJsonPath('data.ingredients_count', 5)
            ->assertJsonPath('data.ingredients.*.original_quantity_text', ['1/2 cup', 'to taste', 'a little', 'as required', '1-2'])
            ->assertJsonPath('data.ingredients.0.quantity.value', '0.5')
            ->assertJsonPath('data.ingredients.0.quantity.unit.code', 'cup')
            ->assertJsonPath('data.ingredients.0.ingredient.id', $lentils->id)
            ->assertJsonPath('data.ingredients.2.quantity.kind', 'unparsed')
            ->assertJsonPath('data.ingredients.2.quantity.value', null)
            ->assertJsonPath('data.ingredients.4.quantity.value', '1')
            ->assertJsonPath('data.ingredients.4.quantity.upper_bound', '2')
            ->assertJsonPath('data.instructions.*.source_order', [1, 2])
            ->assertJsonPath('data.sources.0.source_url', 'https://example.test/parippu?ref=1&x=2')
            ->assertJsonPath('data.sources.0.rights_status', 'unreviewed');

        $recipeId = $response->json('data.id');
        $this->assertDatabaseHas('recipe_ingredients', [
            'recipe_id' => $recipeId,
            'source_ingredient_name' => 'Chilli powder',
            'original_quantity_text' => 'a little',
            'quantity_kind' => 'unparsed',
            'quantity_value' => null,
            'parsed_unit_id' => null,
        ]);
        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $this->admin->id,
            'action' => 'recipe.created',
            'target_type' => 'recipes',
            'target_id' => (string) $recipeId,
        ]);
    }

    public function test_missing_required_recipe_fields_return_field_errors(): void
    {
        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [])
            ->assertUnprocessable()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['source_title', 'source_category_label', 'category']]]);

        $this->assertDatabaseCount('recipes', 0);
    }

    public function test_recipe_requires_exactly_one_existing_category(): void
    {
        $base = ['source_title' => 'Curry', 'source_category_label' => 'Curry'];

        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [...$base, 'category' => 'dhal'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['category']]]);

        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [...$base, 'category' => ['brinjal', 'potato']])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['category']]]);

        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [...$base, 'category' => 'brinjal', 'categories' => ['potato']])
            ->assertUnprocessable()
            ->assertJsonPath('error.details.categories.0', 'A recipe has exactly one main category; send a single category slug in "category".');

        $this->assertDatabaseCount('recipes', 0);
    }

    public function test_invalid_quantity_shapes_are_rejected_and_nothing_is_saved(): void
    {
        $response = $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_title' => 'Curry',
            'source_category_label' => 'Brinjal',
            'category' => 'brinjal',
            'ingredients' => [
                ['source_order' => 1, 'source_ingredient_name' => 'Salt', 'original_quantity_text' => 'to taste', 'quantity_kind' => 'qualitative', 'quantity_value' => 1],
                ['source_order' => 2, 'source_ingredient_name' => 'Rice', 'original_quantity_text' => '2 cups', 'quantity_kind' => 'exact'],
                ['source_order' => 3, 'source_ingredient_name' => 'Onion', 'original_quantity_text' => '2-1', 'quantity_kind' => 'range', 'quantity_value' => 2, 'quantity_upper_bound' => 1],
            ],
        ]);

        $response->assertUnprocessable()->assertJsonStructure(['error' => ['details' => [
            'ingredients.0.quantity_value',
            'ingredients.1.quantity_value',
            'ingredients.2.quantity_upper_bound',
        ]]]);

        $this->assertDatabaseCount('recipes', 0);
        $this->assertDatabaseCount('recipe_ingredients', 0);
    }

    public function test_parsed_unit_cannot_be_assumed_for_unparsed_quantities(): void
    {
        $cup = MeasurementUnit::query()->create(['code' => 'cup', 'label' => 'cup']);

        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_title' => 'Curry',
            'source_category_label' => 'Brinjal',
            'category' => 'brinjal',
            'ingredients' => [
                ['source_order' => 1, 'source_ingredient_name' => 'Flour', 'original_quantity_text' => 'some', 'parsed_unit_id' => $cup->id],
            ],
        ])->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['ingredients.0.parsed_unit_id']]]);
    }

    public function test_duplicate_child_orders_and_relationship_ids_are_rejected(): void
    {
        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_title' => 'Curry',
            'source_category_label' => 'Brinjal',
            'category' => 'brinjal',
            'ingredients' => [
                ['source_order' => 1, 'source_ingredient_name' => 'A', 'ingredient_id' => 999999],
                ['source_order' => 1, 'source_ingredient_name' => 'B', 'parsed_unit_id' => 999999],
            ],
            'instructions' => [
                ['source_order' => 1, 'source_text' => 'One'],
                ['source_order' => 1, 'source_text' => 'Two'],
            ],
        ])->assertUnprocessable()->assertJsonStructure(['error' => ['details' => [
            'ingredients.0.source_order',
            'ingredients.0.ingredient_id',
            'ingredients.1.parsed_unit_id',
            'instructions.0.source_order',
        ]]]);
    }

    public function test_duplicate_source_recipe_identity_is_rejected(): void
    {
        $this->makeRecipe(['source_recipe_id' => 'BRI-001']);

        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_recipe_id' => 'BRI-001',
            'source_title' => 'Copy',
            'source_category_label' => 'Brinjal',
            'category' => 'brinjal',
        ])->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_recipe_id']]]);
    }

    public function test_numeric_time_and_yield_values_require_an_evidence_basis(): void
    {
        $payload = ['source_title' => 'Curry', 'source_category_label' => 'Brinjal', 'category' => 'brinjal'];

        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [...$payload, 'preparation_minutes' => 15, 'base_servings' => 4])
            ->assertUnprocessable()
            ->assertJsonStructure(['error' => ['details' => ['preparation_time_basis', 'yield_basis']]]);

        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            ...$payload,
            'preparation_minutes' => 15,
            'preparation_time_basis' => 'source_stated',
            'source_preparation_time_text' => '15 minutes',
            'base_servings' => 4,
            'yield_basis' => 'source_stated',
        ])->assertCreated()
            ->assertJsonPath('data.preparation_minutes', 15)
            ->assertJsonPath('data.base_servings', '4');
    }

    public function test_workflow_fields_cannot_be_set_through_create_or_update(): void
    {
        $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_title' => 'Curry',
            'source_category_label' => 'Brinjal',
            'category' => 'brinjal',
            'publication_status' => 'published',
            'validation_status' => 'validated',
        ])->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['publication_status', 'validation_status']]]);

        $recipe = $this->makeRecipe();
        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/recipes/{$recipe->id}", ['publication_status' => 'published'])
            ->assertUnprocessable();

        $this->assertSame('draft', $recipe->refresh()->publication_status);
    }

    public function test_admin_updates_recipe_fields_and_category(): void
    {
        $recipe = $this->makeRecipe(['source_title' => 'Polos ambula', 'source_category_label' => 'Polos']);

        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/recipes/{$recipe->id}", [
            'display_title' => 'Young Jackfruit Curry',
            'category' => 'jackfruit',
        ])->assertOk()
            ->assertJsonPath('data.display_title', 'Young Jackfruit Curry')
            ->assertJsonPath('data.source_title', 'Polos ambula')
            ->assertJsonPath('data.source_category_label', 'Polos')
            ->assertJsonPath('data.category.slug', 'jackfruit');

        $this->assertDatabaseHas('admin_activity_logs', [
            'action' => 'recipe.updated',
            'target_id' => (string) $recipe->id,
        ]);
    }

    public function test_update_checks_evidence_basis_against_existing_values(): void
    {
        $recipe = $this->makeRecipe();

        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/recipes/{$recipe->id}", ['cooking_minutes' => 30])
            ->assertUnprocessable()
            ->assertJsonStructure(['error' => ['details' => ['cooking_time_basis']]]);

        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/recipes/{$recipe->id}", ['cooking_minutes' => 30, 'cooking_time_basis' => 'estimated'])
            ->assertOk()
            ->assertJsonPath('data.cooking_minutes', 30);

        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/recipes/{$recipe->id}", ['cooking_time_basis' => 'unknown'])
            ->assertUnprocessable();
    }

    public function test_update_rejects_nested_children_and_null_required_fields(): void
    {
        $recipe = $this->makeRecipe();

        $this->asSessionUser($this->admin)->patchJson("/api/v1/admin/recipes/{$recipe->id}", [
            'source_title' => null,
            'ingredients' => [['source_order' => 1, 'source_ingredient_name' => 'Salt']],
        ])->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['source_title', 'ingredients']]]);
    }

    public function test_admin_listing_includes_unpublished_recipes_with_filters_and_counts(): void
    {
        $draft = $this->makeRecipe(['source_title' => 'Draft potato', 'category' => 'potato']);
        $this->makePublishedRecipe(['source_title' => 'Published potato', 'category' => 'potato']);
        RecipeIngredient::query()->create(['recipe_id' => $draft->id, 'source_order' => 1, 'source_ingredient_name' => 'Potato']);

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/recipes?category=potato')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.pagination.total', 2);

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/recipes?publication_status=draft&q=potato')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $draft->id)
            ->assertJsonPath('data.0.ingredients_count', 1)
            ->assertJsonPath('data.0.publication_status', 'draft');

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/recipes?publication_status=live')
            ->assertUnprocessable();
    }

    public function test_admin_can_view_a_draft_recipe_with_full_provenance(): void
    {
        $recipe = $this->makeRecipe(['source_recipe_id' => 'PUM-003']);
        RecipeSource::query()->create(['recipe_id' => $recipe->id, 'source_title' => 'Source', 'evidence_notes' => 'Recaptured']);

        $this->asSessionUser($this->admin)->getJson("/api/v1/admin/recipes/{$recipe->id}")
            ->assertOk()
            ->assertJsonPath('data.source_recipe_id', 'PUM-003')
            ->assertJsonPath('data.sources.0.evidence_notes', 'Recaptured');

        $this->asSessionUser($this->admin)->getJson('/api/v1/admin/recipes/999999')
            ->assertNotFound()
            ->assertJsonPath('error.code', 'not_found');
    }

    public function test_archiving_hides_a_recipe_from_the_public_catalog_and_is_idempotent(): void
    {
        $recipe = $this->makePublishedRecipe();
        RecipeSource::query()->create(['recipe_id' => $recipe->id, 'source_title' => 'Source']);

        $this->asSessionUser($this->admin)->postJson("/api/v1/admin/recipes/{$recipe->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'archived')
            ->assertJsonPath('data.sources_count', 1);

        $this->assertNotNull($recipe->refresh()->archived_at);
        $this->getJson("/api/v1/recipes/{$recipe->id}")->assertNotFound();

        $this->asSessionUser($this->admin)->postJson("/api/v1/admin/recipes/{$recipe->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'archived');

        $this->assertSame(1, AdminActivityLog::query()->where('action', 'recipe.archived')->count());
    }

    public function test_draft_recipe_without_provenance_can_be_deleted_with_its_lines(): void
    {
        $recipe = $this->makeRecipe();
        $line = RecipeIngredient::query()->create(['recipe_id' => $recipe->id, 'source_order' => 1, 'source_ingredient_name' => 'Salt']);
        $step = RecipeInstruction::query()->create(['recipe_id' => $recipe->id, 'source_order' => 1, 'source_text' => 'Mix.']);

        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/recipes/{$recipe->id}")
            ->assertOk()
            ->assertJsonPath('data', null);

        $this->assertDatabaseMissing('recipes', ['id' => $recipe->id]);
        $this->assertDatabaseMissing('recipe_ingredients', ['id' => $line->id]);
        $this->assertDatabaseMissing('recipe_instructions', ['id' => $step->id]);
        $this->assertDatabaseHas('admin_activity_logs', ['action' => 'recipe.deleted', 'target_id' => (string) $recipe->id]);
    }

    public function test_recipes_with_sources_or_outside_draft_cannot_be_deleted(): void
    {
        $withSource = $this->makeRecipe();
        RecipeSource::query()->create(['recipe_id' => $withSource->id, 'source_url' => 'https://example.test/r']);
        $published = $this->makePublishedRecipe();

        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/recipes/{$withSource->id}")
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'conflict');

        $this->asSessionUser($this->admin)->deleteJson("/api/v1/admin/recipes/{$published->id}")
            ->assertStatus(409)
            ->assertJsonPath('error.message', 'Only draft recipes can be deleted. Archive this recipe instead.');

        $this->assertDatabaseHas('recipes', ['id' => $withSource->id]);
        $this->assertDatabaseHas('recipes', ['id' => $published->id]);
        $this->assertDatabaseCount('recipe_sources', 1);
    }

    public function test_text_inputs_are_stored_without_rewording(): void
    {
        $response = $this->asSessionUser($this->admin)->postJson('/api/v1/admin/recipes', [
            'source_title' => 'Kos (Jak) Curry — village style',
            'source_category_label' => 'Jack',
            'category' => 'jackfruit',
            'ingredients' => [
                ['source_order' => 1, 'source_ingredient_name' => 'Goraka', 'original_quantity_text' => '2–3 pieces', 'original_unit_text' => 'pcs (small)'],
            ],
        ])->assertCreated();

        $line = RecipeIngredient::query()->findOrFail($response->json('data.ingredients.0.id'));
        $this->assertSame('2–3 pieces', $line->original_quantity_text);
        $this->assertSame('pcs (small)', $line->original_unit_text);
        $this->assertSame('Kos (Jak) Curry — village style', Recipe::query()->findOrFail($response->json('data.id'))->source_title);
    }
}
