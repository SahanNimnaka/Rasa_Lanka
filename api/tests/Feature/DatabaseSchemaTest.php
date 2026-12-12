<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\MeasurementUnit;
use App\Models\Permission;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\RecipeIngredient;
use App\Models\RecipeInstruction;
use App\Models\RecipeSource;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_reference_data_matches_the_approved_categories_and_role_baseline(): void
    {
        $this->assertSame(
            ['Brinjal', 'Chicken', 'Jackfruit', 'Parippu', 'Potato', 'Pumpkin'],
            RecipeCategory::query()->orderBy('sort_order')->pluck('name')->all(),
        );

        $this->assertSame(
            ['customer', 'super_admin', 'content_admin', 'support_admin'],
            Role::query()->orderByRaw("CASE key WHEN 'customer' THEN 1 WHEN 'super_admin' THEN 2 WHEN 'content_admin' THEN 3 ELSE 4 END")
                ->pluck('key')
                ->all(),
        );
        $this->assertDatabaseCount('permissions', 29);
    }

    public function test_users_keep_the_customer_default_and_role_relation(): void
    {
        $user = User::factory()->create();
        $user->refresh();

        $this->assertSame('customer', $user->role);
        $this->assertSame('customer', $user->assignedRole->key);
        $this->assertSame('active', $user->account_status);
    }

    public function test_recipe_requires_one_valid_category_and_source_identity(): void
    {
        $category = RecipeCategory::query()->firstOrFail();

        $recipe = Recipe::query()->create([
            'source_title' => 'Original source title',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ]);

        $this->assertSame($category->id, $recipe->category->id);

        $this->expectException(QueryException::class);
        Recipe::query()->create([
            'source_title' => 'Invalid category',
            'source_category_label' => 'Unknown',
            'category_id' => 999999,
        ]);
    }

    public function test_recipe_source_title_is_required_while_public_fields_can_remain_unset(): void
    {
        $recipe = $this->createRecipe();
        $this->assertNull($recipe->display_title);
        $this->assertNull($recipe->display_description);

        $this->expectException(QueryException::class);
        Recipe::query()->create([
            'source_title' => null,
            'source_category_label' => 'Brinjal',
            'category_id' => RecipeCategory::query()->where('slug', 'brinjal')->value('id'),
        ]);
    }

    public function test_source_quantity_and_provenance_text_are_preserved_verbatim(): void
    {
        $recipe = $this->createRecipe();
        $source = RecipeSource::query()->create([
            'recipe_id' => $recipe->id,
            'source_id' => 'SRC-007',
            'source_title' => 'Original page title',
            'source_url' => 'https://example.test/recipes/source-007',
            'source_workbook' => 'Master.xlsx',
            'source_sheet' => 'All_Recipes_ML_Dataset',
            'source_row' => 14,
            'source_reference' => 'Workbook row 14; quantity text 1-2 cups',
        ]);
        $line = RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Green gram',
            'original_quantity_text' => '1-2 cups',
            'original_unit_text' => 'dry measure',
            'quantity_kind' => 'unparsed',
        ]);

        $this->assertSame('SRC-007', $recipe->sources->firstOrFail()->source_id);
        $this->assertSame('SRC-007', $source->source_id);
        $this->assertSame('https://example.test/recipes/source-007', $source->source_url);
        $this->assertSame('1-2 cups', $line->original_quantity_text);
        $this->assertSame('dry measure', $line->original_unit_text);
        $this->assertNull($line->quantity_value);
        $this->assertNull($line->quantity_upper_bound);
        $this->assertNull($line->parsed_unit_id);
    }

    public function test_supported_quantity_ranges_keep_both_values_and_their_parsed_unit(): void
    {
        $unit = MeasurementUnit::query()->create([
            'code' => 'cup',
            'label' => 'cup',
            'dimension' => 'volume',
        ]);
        $line = RecipeIngredient::query()->create([
            'recipe_id' => $this->createRecipe()->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Rice',
            'original_quantity_text' => '1-2 cups',
            'original_unit_text' => 'cups',
            'quantity_kind' => 'range',
            'quantity_value' => 1,
            'quantity_upper_bound' => 2,
            'parsed_unit_id' => $unit->id,
        ]);

        $this->assertSame('range', $line->quantity_kind);
        $this->assertSame('1.0000', $line->quantity_value);
        $this->assertSame('2.0000', $line->quantity_upper_bound);
        $this->assertSame('cup', $line->parsedUnit->code);
    }

    public function test_ingredient_normalized_names_are_unique(): void
    {
        Ingredient::query()->create([
            'canonical_name' => 'Green gram',
            'normalized_name' => 'green gram',
        ]);

        $this->expectException(QueryException::class);
        Ingredient::query()->create([
            'canonical_name' => 'Green Gram',
            'normalized_name' => 'green gram',
        ]);
    }

    public function test_recipe_instruction_order_is_unique(): void
    {
        $recipe = $this->createRecipe();

        RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Salt',
            'original_quantity_text' => 'to taste',
            'quantity_kind' => 'qualitative',
        ]);
        RecipeInstruction::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_text' => 'Mix the ingredients.',
        ]);

        $this->expectException(QueryException::class);
        RecipeInstruction::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_text' => 'Duplicate step order.',
        ]);
    }

    public function test_recipe_child_rows_cascade_when_recipe_is_deleted(): void
    {
        $recipe = $this->createRecipe();
        $ingredientLine = RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Salt',
            'original_quantity_text' => 'to taste',
            'quantity_kind' => 'qualitative',
        ]);
        $instruction = RecipeInstruction::query()->create([
            'recipe_id' => $recipe->id,
            'source_order' => 1,
            'source_text' => 'Mix the ingredients.',
        ]);

        $recipe->delete();

        $this->assertDatabaseMissing('recipe_ingredients', ['id' => $ingredientLine->id]);
        $this->assertDatabaseMissing('recipe_instructions', ['id' => $instruction->id]);
    }

    public function test_referenced_categories_ingredients_and_sources_cannot_be_deleted(): void
    {
        $recipe = $this->createRecipe();
        $category = $recipe->category;
        $source = RecipeSource::query()->create([
            'recipe_id' => $recipe->id,
            'source_title' => 'Source record',
        ]);
        $ingredient = Ingredient::query()->create([
            'canonical_name' => 'Lentils',
            'normalized_name' => 'lentils',
        ]);
        RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id,
            'ingredient_id' => $ingredient->id,
            'source_order' => 1,
            'source_ingredient_name' => 'Lentils',
            'original_quantity_text' => '1 cup',
            'quantity_kind' => 'unparsed',
        ]);

        foreach ([$category, $ingredient] as $record) {
            try {
                $record->delete();
                $this->fail('A referenced record was deleted despite its restrict constraint.');
            } catch (QueryException) {
                $this->assertTrue(true);
            }
        }

        try {
            $recipe->delete();
            $this->fail('A recipe with retained source provenance was deleted.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }
    }

    public function test_role_permission_links_cascade_and_audit_actor_is_retained_as_null(): void
    {
        $role = Role::query()->where('key', 'content_admin')->firstOrFail();
        $permission = Permission::query()->create(['key' => 'recipes.review']);
        $role->permissions()->attach($permission->id);

        $permission->delete();
        $this->assertDatabaseCount('role_permissions', 54);

        $user = User::factory()->create();
        $logId = DB::table('admin_activity_logs')->insertGetId([
            'actor_id' => $user->id,
            'action' => 'customer.export',
            'target_type' => 'user',
            'target_id' => 'sample-target',
            'context' => json_encode(['reason' => 'test'], JSON_THROW_ON_ERROR),
        ]);

        $user->delete();

        $this->assertDatabaseHas('admin_activity_logs', ['id' => $logId, 'actor_id' => null]);
    }

    private function createRecipe(): Recipe
    {
        return Recipe::query()->create([
            'source_title' => 'Test source title',
            'source_category_label' => 'Brinjal',
            'category_id' => RecipeCategory::query()->where('slug', 'brinjal')->value('id'),
        ]);
    }
}
