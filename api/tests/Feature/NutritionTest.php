<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

class NutritionTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private const ADMIN = '/api/v1/admin/nutrition';

    private function asAdmin(string $role = 'super_admin'): static
    {
        return $this->actingAs(User::factory()->create(['role' => $role]))->withSession(['mfa_verified' => true]);
    }

    private function ingredient(string $name = 'Brinjal'): Ingredient
    {
        return Ingredient::query()->create(['canonical_name' => $name, 'normalized_name' => Ingredient::normalizeName($name), 'status' => 'active']);
    }

    public function test_admin_can_add_edit_and_delete_ingredient_nutrition(): void
    {
        $ingredient = $this->ingredient();
        $url = self::ADMIN."/ingredients/{$ingredient->id}";

        $this->asAdmin()->putJson($url, ['energy_kcal' => 30.76, 'protein_g' => 1.48, 'description' => 'A purple vegetable.', 'notes' => 'Internal'])
            ->assertCreated()
            ->assertJsonPath('data.description', 'A purple vegetable.')
            ->assertJsonPath('data.nutrition.energy_kcal', 30.76);

        $this->getJson("/api/v1/ingredients/{$ingredient->id}")->assertOk()
            ->assertJsonPath('data.description', 'A purple vegetable.')
            ->assertJsonPath('data.nutrition.basis', 'per_100g')
            ->assertJsonPath('data.nutrition.protein_g', 1.48)
            ->assertJsonMissingPath('data.nutrition.notes');

        $this->asAdmin()->putJson($url, ['energy_kcal' => 31.5])->assertOk()
            ->assertJsonPath('data.nutrition.energy_kcal', 31.5)
            ->assertJsonPath('data.description', 'A purple vegetable.');
        $this->assertDatabaseCount('nutrition_facts', 1);

        $this->asAdmin()->deleteJson($url)->assertNoContent();
        $this->assertDatabaseCount('nutrition_facts', 0);
        $this->getJson("/api/v1/ingredients/{$ingredient->id}")->assertOk()->assertJsonPath('data.nutrition', null);
        $this->asAdmin()->deleteJson($url)->assertNotFound();

        foreach (['nutrition.create', 'nutrition.update', 'nutrition.delete'] as $action) {
            $this->assertDatabaseHas('admin_activity_logs', ['action' => $action, 'target_type' => 'ingredient', 'target_id' => (string) $ingredient->id]);
        }
    }

    public function test_recipe_page_shows_recipe_and_ingredient_nutrition(): void
    {
        $recipe = $this->makePublishedRecipe(['source_description' => 'Original text']);
        $ingredient = $this->ingredient();
        $recipe->ingredients()->create(['ingredient_id' => $ingredient->id, 'source_order' => 1, 'source_ingredient_name' => 'Brinjal']);

        $this->asAdmin()->putJson(self::ADMIN."/recipes/{$recipe->id}", [
            'energy_kcal' => 564.9, 'confidence' => 'low', 'salt_not_counted' => true, 'description' => 'Short text',
        ])->assertCreated();
        $this->asAdmin()->putJson(self::ADMIN."/ingredients/{$ingredient->id}", ['energy_kcal' => 30.5, 'description' => 'Purple'])->assertCreated();

        $this->getJson("/api/v1/recipes/{$recipe->id}")->assertOk()
            ->assertJsonPath('data.summary', 'Short text')
            ->assertJsonPath('data.nutrition.basis', 'per_serving')
            ->assertJsonPath('data.nutrition.energy_kcal', 564.9)
            ->assertJsonPath('data.nutrition.salt_not_counted', true)
            ->assertJsonPath('data.ingredients.0.ingredient.description', 'Purple')
            ->assertJsonPath('data.ingredients.0.ingredient.nutrition.energy_kcal', 30.5);
        $this->assertSame('Original text', $recipe->fresh()->source_description);

        $this->asAdmin()->deleteJson(self::ADMIN."/recipes/{$recipe->id}")->assertNoContent();
        $this->getJson("/api/v1/recipes/{$recipe->id}")->assertOk()->assertJsonPath('data.nutrition', null);
    }

    public function test_lists_can_be_searched_and_filtered(): void
    {
        $this->ingredient('Pumpkin')->nutrition()->create(['energy_kcal' => 25.98]);
        $this->ingredient('Pandan');
        $this->makeRecipe(['source_title' => 'Batu Moju']);
        $this->makeRecipe(['source_title' => 'Kos Mallum']);

        $this->asAdmin()->getJson(self::ADMIN.'/ingredients')->assertOk()->assertJsonPath('meta.pagination.total', 2);
        $this->getJson(self::ADMIN.'/ingredients?has_nutrition=no')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Pandan');
        $this->getJson(self::ADMIN.'/ingredients?has_nutrition=yes&search=PUMP')->assertJsonCount(1, 'data')->assertJsonPath('data.0.nutrition.energy_kcal', 25.98);
        $this->getJson(self::ADMIN.'/recipes?search=moju')->assertJsonCount(1, 'data')->assertJsonPath('data.0.basis', 'per_serving');
    }

    public function test_invalid_values_are_rejected(): void
    {
        $url = self::ADMIN.'/ingredients/'.$this->ingredient()->id;

        $this->asAdmin()->putJson($url, ['protein_g' => 1])->assertUnprocessable();
        $this->putJson($url, ['energy_kcal' => -1])->assertUnprocessable();
        $this->putJson($url, ['energy_kcal' => 50, 'protein_g' => 101])->assertUnprocessable();
        $this->putJson($url, ['energy_kcal' => 50, 'fat_g' => 1, 'saturated_fat_g' => 2])->assertUnprocessable();
        $this->assertDatabaseCount('nutrition_facts', 0);
    }

    public function test_only_admins_with_permission_can_manage_nutrition(): void
    {
        $url = self::ADMIN.'/ingredients/'.$this->ingredient()->id;

        $this->putJson($url, ['energy_kcal' => 1])->assertUnauthorized();
        $this->asAdmin('customer')->putJson($url, ['energy_kcal' => 1])->assertForbidden();
        $this->asAdmin('support_admin')->putJson($url, ['energy_kcal' => 1])->assertForbidden();
        $this->asAdmin('customer')->getJson(self::ADMIN.'/recipes')->assertForbidden();
        $this->assertDatabaseCount('nutrition_facts', 0);
    }

    public function test_import_covers_the_catalogue_and_keeps_admin_edits(): void
    {
        $this->artisan('recipes:import', ['--publish' => true])->assertSuccessful();

        $this->artisan('nutrition:import', ['--dry-run' => true])->assertSuccessful();
        $this->assertDatabaseCount('nutrition_facts', 0);

        $this->artisan('nutrition:import')->assertSuccessful();
        $this->assertSame(47, Recipe::query()->has('nutrition')->count());
        $this->assertSame(0, Ingredient::query()->whereNull('description')->count());
        // Pandan, goraka, lemongrass, water and an unmeasured garnish have no values in the research.
        $this->assertSame(10, Ingredient::query()->doesntHave('nutrition')->count());

        $recipe = Recipe::query()->where('source_recipe_id', 'BRI-001')->firstOrFail();
        $this->assertSame(564.9, $recipe->nutrition->energy_kcal);
        $this->assertSame('low', $recipe->nutrition->confidence);

        $recipe->nutrition->update(['energy_kcal' => 500]);
        $brinjal = Ingredient::query()->where('normalized_name', 'brinjal')->firstOrFail();
        $brinjal->update(['description' => 'Edited']);

        $this->artisan('nutrition:import')->assertSuccessful();
        $this->assertSame(500.0, $recipe->nutrition()->first()->energy_kcal);

        $this->artisan('nutrition:import', ['--overwrite' => true])->assertSuccessful();
        $this->assertSame(564.9, $recipe->nutrition()->first()->energy_kcal);
        $this->assertSame('Edited', $brinjal->fresh()->description);
    }

    public function test_public_pages_work_before_the_table_is_migrated(): void
    {
        $recipe = $this->makePublishedRecipe();
        $ingredient = $this->ingredient();
        Schema::drop('nutrition_facts');

        $this->getJson("/api/v1/recipes/{$recipe->id}")->assertOk()->assertJsonPath('data.nutrition', null);
        $this->getJson("/api/v1/ingredients/{$ingredient->id}")->assertOk();
    }
}
