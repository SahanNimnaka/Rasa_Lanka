<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\MeasurementUnit;
use App\Models\RecipeIngredient;
use App\Models\RecipeInstruction;
use App\Models\RecipeSource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

class PublicRecipeApiTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    public function test_listing_returns_only_published_recipes_with_pagination_metadata(): void
    {
        $published = $this->makePublishedRecipe(['source_title' => 'Wambatu moju']);
        $this->makeRecipe(['source_title' => 'Draft recipe']);
        $this->makeRecipe(['source_title' => 'Unpublished recipe', 'publication_status' => 'unpublished']);
        $this->makeRecipe(['source_title' => 'Archived recipe', 'publication_status' => 'archived', 'archived_at' => now()]);

        $this->getJson('/api/v1/recipes')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $published->id)
            ->assertJsonPath('data.0.name', 'Wambatu moju')
            ->assertJsonPath('data.0.category.slug', 'brinjal')
            ->assertJsonPath('meta.pagination.total', 1)
            ->assertJsonPath('meta.pagination.current_page', 1)
            ->assertJsonPath('meta.pagination.per_page', 15)
            ->assertJsonStructure(['links' => ['first', 'last', 'prev', 'next']]);
    }

    public function test_listing_paginates_in_the_database(): void
    {
        foreach (['A', 'B', 'C', 'D', 'E'] as $letter) {
            $this->makePublishedRecipe(['source_title' => "Recipe {$letter}"]);
        }

        $this->getJson('/api/v1/recipes?per_page=2&page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.*.name', ['Recipe C', 'Recipe D'])
            ->assertJsonPath('meta.pagination.total', 5)
            ->assertJsonPath('meta.pagination.last_page', 3)
            ->assertJsonPath('meta.pagination.from', 3);
    }

    public function test_invalid_pagination_and_sort_parameters_are_rejected(): void
    {
        $this->getJson('/api/v1/recipes?per_page=101')
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['per_page']]]);

        $this->getJson('/api/v1/recipes?page=0')->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['page']]]);
        $this->getJson('/api/v1/recipes?sort=source_title;drop')->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['sort']]]);
    }

    public function test_search_matches_display_or_source_title_case_insensitively(): void
    {
        $this->makePublishedRecipe(['source_title' => 'Ala Thel Dala']);
        $this->makePublishedRecipe(['source_title' => 'Source wording', 'display_title' => 'Devilled Potato']);
        $this->makePublishedRecipe(['source_title' => 'Chicken curry', 'category' => 'chicken']);

        $this->getJson('/api/v1/recipes?q=potato')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Devilled Potato');

        $this->getJson('/api/v1/recipes?q=THEL')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Ala Thel Dala');
    }

    public function test_search_treats_like_wildcards_literally(): void
    {
        $this->makePublishedRecipe(['source_title' => 'Plain curry']);
        $this->makePublishedRecipe(['source_title' => '100% coconut curry']);

        $this->getJson('/api/v1/recipes?q=%25')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', '100% coconut curry');

        $this->getJson('/api/v1/recipes?q=_')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_category_filter_uses_the_category_slug(): void
    {
        $this->makePublishedRecipe(['source_title' => 'Brinjal moju', 'category' => 'brinjal']);
        $this->makePublishedRecipe(['source_title' => 'Parippu curry', 'category' => 'parippu', 'source_category_label' => 'Dhal']);

        $this->getJson('/api/v1/recipes?category=parippu')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Parippu curry')
            ->assertJsonPath('data.0.category.name', 'Parippu');

        $this->getJson('/api/v1/recipes?category=dhal')
            ->assertUnprocessable()
            ->assertJsonStructure(['error' => ['details' => ['category']]]);
    }

    public function test_sort_orders_by_name_or_newest(): void
    {
        $this->makePublishedRecipe(['source_title' => 'Banana flower curry', 'published_at' => now()->subDays(2)]);
        $this->makePublishedRecipe(['source_title' => 'ambul thiyal', 'published_at' => now()->subDay()]);
        $this->makePublishedRecipe(['source_title' => 'Curd rice', 'published_at' => now()]);

        $this->getJson('/api/v1/recipes')
            ->assertJsonPath('data.*.name', ['ambul thiyal', 'Banana flower curry', 'Curd rice']);

        $this->getJson('/api/v1/recipes?sort=newest')
            ->assertJsonPath('data.*.name', ['Curd rice', 'ambul thiyal', 'Banana flower curry']);
    }

    public function test_recipe_detail_returns_ordered_relationships_and_original_quantity_wording(): void
    {
        $recipe = $this->makePublishedRecipe([
            'source_title' => 'Parippu curry',
            'category' => 'parippu',
            'source_category_label' => 'Dhal',
            'source_yield_text' => 'Serves 4',
            'base_servings' => 4,
            'yield_basis' => 'source_stated',
            'preparation_minutes' => 10,
            'preparation_time_basis' => 'source_stated',
            'source_preparation_time_text' => '10 mins',
        ]);
        $cup = MeasurementUnit::query()->create(['code' => 'cup', 'label' => 'cup', 'dimension' => 'volume']);
        $lentils = Ingredient::query()->create(['canonical_name' => 'Red lentils', 'normalized_name' => 'red lentils']);

        RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id, 'source_order' => 3, 'source_ingredient_name' => 'Salt',
            'original_quantity_text' => 'to taste', 'quantity_kind' => 'qualitative', 'source_notes' => 'Reviewer-only note',
        ]);
        RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id, 'source_order' => 1, 'source_ingredient_name' => 'Masoor dhal',
            'ingredient_id' => $lentils->id, 'original_quantity_text' => '1/2', 'original_unit_text' => 'cup',
            'quantity_kind' => 'exact', 'quantity_value' => 0.5, 'parsed_unit_id' => $cup->id,
        ]);
        RecipeIngredient::query()->create([
            'recipe_id' => $recipe->id, 'source_order' => 2, 'source_ingredient_name' => 'Coconut milk',
            'original_quantity_text' => 'as required', 'quantity_kind' => 'unspecified',
        ]);
        RecipeInstruction::query()->create(['recipe_id' => $recipe->id, 'source_order' => 2, 'source_text' => 'Add coconut milk.']);
        RecipeInstruction::query()->create(['recipe_id' => $recipe->id, 'source_order' => 1, 'source_text' => 'wash dhal', 'display_text' => 'Wash the dhal.']);
        RecipeSource::query()->create([
            'recipe_id' => $recipe->id, 'source_title' => 'Original page', 'source_url' => 'https://example.test/parippu',
            'source_workbook' => 'Master.xlsx', 'rights_status' => 'unreviewed', 'evidence_notes' => 'Internal evidence',
        ]);

        $response = $this->getJson("/api/v1/recipes/{$recipe->id}")
            ->assertOk()
            ->assertJsonPath('data.name', 'Parippu curry')
            ->assertJsonPath('data.category.slug', 'parippu')
            ->assertJsonPath('data.servings_label', 'Serves 4')
            ->assertJsonPath('data.base_servings', '4')
            ->assertJsonPath('data.yield_basis', 'source_stated')
            ->assertJsonPath('data.prep_minutes', 10)
            ->assertJsonPath('data.time_basis.preparation', 'source_stated')
            ->assertJsonPath('data.time_text.preparation', '10 mins')
            ->assertJsonPath('data.ingredients.*.order', [1, 2, 3])
            ->assertJsonPath('data.ingredients.*.original_quantity_text', ['1/2', 'as required', 'to taste'])
            ->assertJsonPath('data.ingredients.0.name', 'Masoor dhal')
            ->assertJsonPath('data.ingredients.0.ingredient.name', 'Red lentils')
            ->assertJsonPath('data.ingredients.0.original_unit_text', 'cup')
            ->assertJsonPath('data.ingredients.0.quantity.kind', 'exact')
            ->assertJsonPath('data.ingredients.0.quantity.value', '0.5')
            ->assertJsonPath('data.ingredients.0.quantity.unit.code', 'cup')
            ->assertJsonPath('data.ingredients.2.quantity.kind', 'qualitative')
            ->assertJsonPath('data.ingredients.2.quantity.value', null)
            ->assertJsonPath('data.ingredients.2.quantity.unit', null)
            ->assertJsonPath('data.instructions.*.step', [1, 2])
            ->assertJsonPath('data.instructions.*.text', ['Wash the dhal.', 'Add coconut milk.'])
            ->assertJsonPath('data.sources.0.title', 'Original page')
            ->assertJsonPath('data.sources.0.url', 'https://example.test/parippu');

        $response->assertJsonMissingPath('data.sources.0.evidence_notes')
            ->assertJsonMissingPath('data.sources.0.source_workbook')
            ->assertJsonMissingPath('data.sources.0.rights_status')
            ->assertJsonMissingPath('data.ingredients.0.source_notes')
            ->assertJsonMissingPath('data.validation_status')
            ->assertDontSee('Reviewer-only note')
            ->assertDontSee('Internal evidence');
    }

    public function test_unpublished_missing_and_malformed_recipe_ids_return_not_found(): void
    {
        $draft = $this->makeRecipe();
        $archived = $this->makeRecipe(['publication_status' => 'archived', 'archived_at' => now()]);

        foreach ([$draft->id, $archived->id, 999999] as $id) {
            $this->getJson("/api/v1/recipes/{$id}")
                ->assertNotFound()
                ->assertJsonPath('error.code', 'not_found')
                ->assertJsonPath('error.message', 'The requested resource was not found.')
                ->assertDontSee('App\\Models');
        }

        $this->getJson('/api/v1/recipes/not-a-number')->assertNotFound()->assertJsonPath('error.code', 'not_found');
    }

    public function test_listing_query_count_does_not_grow_with_the_number_of_recipes(): void
    {
        $this->makePublishedRecipe(['source_title' => 'Only recipe']);
        $single = $this->countQueries(fn () => $this->getJson('/api/v1/recipes')->assertOk());

        foreach (range(1, 6) as $number) {
            $this->makePublishedRecipe(['source_title' => "Recipe {$number}", 'category' => $number % 2 ? 'potato' : 'pumpkin']);
        }
        $many = $this->countQueries(fn () => $this->getJson('/api/v1/recipes')->assertOk()->assertJsonCount(7, 'data'));

        $this->assertSame($single, $many);
    }

    private function countQueries(callable $callback): int
    {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $callback();
        $count = count(DB::getQueryLog());
        DB::disableQueryLog();

        return $count;
    }
}
