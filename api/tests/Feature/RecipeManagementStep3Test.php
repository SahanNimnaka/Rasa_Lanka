<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\Ingredient;
use App\Models\MeasurementUnit;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\User;
use App\Support\AdminActivity;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class RecipeManagementStep3Test extends TestCase
{
    use RefreshDatabase;

    private function makeRecipe(array $overrides = []): Recipe
    {
        $cat = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();

        return Recipe::query()->create(array_merge([
            'source_title' => 'Test source title',
            'source_category_label' => 'Brinjal',
            'category_id' => $cat->id,
        ], $overrides));
    }

    public function test_public_can_list_published_recipes_only(): void
    {
        $this->makeRecipe(['publication_status' => 'published']);
        $this->makeRecipe(['publication_status' => 'draft']);
        $res = $this->getJson('/api/v1/recipes');
        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
    }

    public function test_public_cannot_view_draft_recipe(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'draft']);
        $this->getJson("/api/v1/recipes/{$r->id}")->assertStatus(403);
    }

    public function test_public_can_view_published_recipe(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);
        $this->getJson("/api/v1/recipes/{$r->id}")->assertOk();
    }

    public function test_recipe_search_and_category_filter(): void
    {
        $this->makeRecipe(['source_title' => 'Alpha Brinjal', 'publication_status' => 'published']);
        $r2 = $this->makeRecipe(['source_title' => 'Beta Chicken', 'publication_status' => 'published']);
        $chicken = RecipeCategory::query()->where('slug', 'chicken')->firstOrFail();
        $r2->update(['category_id' => $chicken->id, 'source_category_label' => 'Chicken']);

        $res = $this->getJson('/api/v1/recipes?search=Alpha');
        $res->assertOk();
        $this->assertCount(1, $res->json('data'));

        $res = $this->getJson('/api/v1/recipes?category=chicken');
        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
    }

    public function test_pagination(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->makeRecipe(['source_title' => "R{$i}", 'publication_status' => 'published']);
        }
        $res = $this->getJson('/api/v1/recipes?per_page=2');
        $res->assertOk();
        $this->assertCount(2, $res->json('data'));
    }

    public function test_customer_cannot_create_recipe(): void
    {
        $user = User::factory()->create();
        $cat = RecipeCategory::query()->firstOrFail();
        $this->actingAs($user)->postJson('/api/v1/recipes', [
            'source_title' => 'X',
            'source_category_label' => 'Brinjal',
            'category_id' => $cat->id,
        ])->assertStatus(403);
    }

    public function test_admin_can_create_recipe(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);
        $cat = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/recipes', [
                'source_title' => 'New Recipe',
                'source_category_label' => 'Brinjal',
                'category_id' => $cat->id,
            ])
            ->assertStatus(201);
    }

    public function test_invalid_category_rejected(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/recipes', [
                'source_title' => 'X',
                'source_category_label' => 'Brinjal',
                'category_id' => 999999,
            ])->assertStatus(422);
    }

    public function test_nonexistent_recipe_returns_404(): void
    {
        $this->getJson('/api/v1/recipes/999999')->assertStatus(404);
    }

    public function test_archive_then_delete(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);
        $r = $this->makeRecipe();
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->deleteJson("/api/v1/recipes/{$r->id}")
            ->assertOk();
        $r->refresh();
        $this->assertSame('archived', $r->publication_status);
    }

    public function test_ingredient_duplicate_normalized_name_rejected(): void
    {
        Ingredient::query()->create(['canonical_name' => 'Lentils', 'normalized_name' => 'lentils']);
        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/ingredients', [
                'canonical_name' => 'Lentils2',
                'normalized_name' => 'lentils',
            ])->assertStatus(422);
    }

    public function test_customer_cannot_create_ingredient(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/ingredients', [
                'canonical_name' => 'X',
                'normalized_name' => 'x',
            ])->assertStatus(403);
    }

    public function test_categories_list_six(): void
    {
        $res = $this->getJson('/api/v1/categories');
        $res->assertOk();
        $this->assertCount(6, $res->json('data'));
    }

    public function test_admin_can_list_all_recipes_including_drafts(): void
    {
        $this->makeRecipe(['publication_status' => 'published']);
        $this->makeRecipe(['publication_status' => 'draft']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson('/api/v1/admin/recipes');

        $res->assertOk();
        $this->assertCount(2, $res->json('data'));
    }

    public function test_admin_can_view_draft_recipe(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'draft']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/admin/recipes/{$r->id}");

        $res->assertOk();
        $this->assertSame('draft', $res->json('data.publication_status'));
    }

    public function test_customer_cannot_access_admin_recipes(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson('/api/v1/admin/recipes')
            ->assertStatus(403);
    }

    public function test_admin_can_manage_ingredient_lines(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/ingredients", [
                'source_order' => 1,
                'source_ingredient_name' => 'Lentils',
                'quantity_kind' => 'exact',
                'quantity_value' => 200,
                'original_quantity_text' => '200g',
            ])
            ->assertStatus(201);

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/ingredients");

        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
        $this->assertSame('Lentils', $res->json('data.0.source_ingredient_name'));
    }

    public function test_admin_can_manage_instructions(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/instructions", [
                'source_order' => 1,
                'source_text' => 'Heat oil in a pan.',
            ])
            ->assertStatus(201);

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/instructions");

        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
        $this->assertSame('Heat oil in a pan.', $res->json('data.0.source_text'));
    }

    public function test_admin_can_manage_sources(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/sources", [
                'source_title' => 'Test Cookbook',
                'source_url' => 'https://example.com/recipe',
            ])
            ->assertStatus(201);

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/sources");

        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
        $this->assertSame('Test Cookbook', $res->json('data.0.source_title'));
    }

    public function test_admin_can_list_measurement_units(): void
    {
        MeasurementUnit::query()->create([
            'code' => 'gram',
            'label' => 'Gram',
            'symbol' => 'g',
            'dimension' => 'mass',
        ]);

        $user = User::factory()->create(['role' => 'super_admin']);
        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson('/api/v1/admin/measurement-units');

        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
        $this->assertSame('gram', $res->json('data.0.code'));
    }

    public function test_ingredient_normalize_name_and_case_insensitive_search(): void
    {
        Ingredient::query()->create([
            'canonical_name' => 'Red Lentils',
            'normalized_name' => Ingredient::normalizeName('Red Lentils'),
        ]);

        $this->assertSame('red lentils', Ingredient::normalizeName('  Red   Lentils  '));

        $res = $this->getJson('/api/v1/ingredients?search=LENTILS');
        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
    }

    public function test_patch_without_ingredients_preserves_existing_lines(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/ingredients", [
                'source_order' => 1,
                'source_ingredient_name' => 'Lentils',
                'quantity_kind' => 'exact',
                'quantity_value' => 200,
            ])
            ->assertStatus(201);

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->patchJson("/api/v1/recipes/{$r->id}", [
                'source_title' => 'Updated title',
                'source_category_label' => 'Brinjal',
                'category_id' => $r->category_id,
            ])
            ->assertOk();

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/ingredients");

        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
        $this->assertSame('Lentils', $res->json('data.0.source_ingredient_name'));
    }

    public function test_public_list_never_exposes_archived_recipes(): void
    {
        $this->makeRecipe(['publication_status' => 'published']);
        $this->makeRecipe(['publication_status' => 'archived']);
        $res = $this->getJson('/api/v1/recipes');
        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
    }

    public function test_public_detail_never_exposes_archived_recipe(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'archived']);
        $this->getJson("/api/v1/recipes/{$r->id}")->assertStatus(403);
    }

    public function test_ordinary_update_cannot_change_publication_status(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'draft']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->patchJson("/api/v1/recipes/{$r->id}", [
                'publication_status' => 'published',
            ])
            ->assertStatus(422);
    }

    public function test_ordinary_update_cannot_change_validation_status(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'draft']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->patchJson("/api/v1/recipes/{$r->id}", [
                'validation_status' => 'validated',
            ])
            ->assertStatus(422);
    }

    public function test_ingredient_deletion_conflict_when_in_use(): void
    {
        $ingredient = Ingredient::query()->create([
            'canonical_name' => 'Lentils',
            'normalized_name' => 'lentils',
        ]);

        $r = $this->makeRecipe(['publication_status' => 'published']);
        $r->ingredients()->create([
            'source_order' => 1,
            'source_ingredient_name' => 'Lentils',
            'ingredient_id' => $ingredient->id,
        ]);

        $user = User::factory()->create(['role' => 'super_admin']);
        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->deleteJson("/api/v1/ingredients/{$ingredient->id}");

        $res->assertStatus(409);
        $this->assertSame('conflict', $res->json('error.code'));
        $this->assertTrue($ingredient->fresh()->exists);
    }

    public function test_invalid_quantity_structure_returns_422(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/ingredients", [
                'source_order' => 1,
                'source_ingredient_name' => 'Lentils',
                'quantity_kind' => 'exact',
            ])
            ->assertStatus(422);
    }

    public function test_range_quantity_requires_upper_bound(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/ingredients", [
                'source_order' => 1,
                'source_ingredient_name' => 'Lentils',
                'quantity_kind' => 'range',
                'quantity_value' => 100,
            ])
            ->assertStatus(422);
    }

    public function test_publish_requires_recipes_publish_permission(): void
    {
        $user = User::factory()->create(['role' => 'support_admin']);
        $r = $this->makeRecipe(['publication_status' => 'draft']);

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/publish")
            ->assertStatus(403);
    }

    public function test_unpublish_requires_recipes_publish_permission(): void
    {
        $user = User::factory()->create(['role' => 'support_admin']);
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/unpublish")
            ->assertStatus(403);
    }

    public function test_restore_requires_recipes_archive_permission(): void
    {
        $user = User::factory()->create(['role' => 'support_admin']);
        $r = $this->makeRecipe(['publication_status' => 'archived']);

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/restore")
            ->assertStatus(403);
    }

    public function test_public_recipe_detail_excludes_internal_reviews(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $res = $this->getJson("/api/v1/recipes/{$r->id}");
        $res->assertOk();
        $this->assertArrayNotHasKey('validation_reviews', $res->json('data'));
    }

    public function test_admin_recipes_require_authentication(): void
    {
        $this->getJson('/api/v1/admin/recipes')->assertStatus(401);
    }

    public function test_admin_recipes_require_mfa(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($user)
            ->getJson('/api/v1/admin/recipes')
            ->assertStatus(403);
    }

    public function test_admin_recipes_require_recipes_view_permission(): void
    {
        $user = User::factory()->create(['role' => 'support_admin']);
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson('/api/v1/admin/recipes')
            ->assertStatus(403);
    }

    public function test_admin_can_update_ingredient_line(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $line = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/ingredients", [
                'source_order' => 1,
                'source_ingredient_name' => 'Lentils',
                'quantity_kind' => 'exact',
                'quantity_value' => 200,
            ])
            ->assertStatus(201)
            ->json('data.id');

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->patchJson("/api/v1/recipes/{$r->id}/ingredients/{$line}", [
                'source_ingredient_name' => 'Red Lentils',
            ])
            ->assertOk();

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/ingredients");

        $res->assertOk();
        $this->assertSame('Red Lentils', $res->json('data.0.source_ingredient_name'));
    }

    public function test_admin_can_delete_ingredient_line(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $line = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/ingredients", [
                'source_order' => 1,
                'source_ingredient_name' => 'Lentils',
            ])
            ->assertStatus(201)
            ->json('data.id');

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->deleteJson("/api/v1/recipes/{$r->id}/ingredients/{$line}")
            ->assertOk();

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/ingredients");

        $res->assertOk();
        $this->assertCount(0, $res->json('data'));
    }

    public function test_admin_can_update_instruction(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $inst = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/instructions", [
                'source_order' => 1,
                'source_text' => 'Heat oil.',
            ])
            ->assertStatus(201)
            ->json('data.id');

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->patchJson("/api/v1/recipes/{$r->id}/instructions/{$inst}", [
                'source_text' => 'Heat oil in a pan.',
            ])
            ->assertOk();

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/instructions");

        $res->assertOk();
        $this->assertSame('Heat oil in a pan.', $res->json('data.0.source_text'));
    }

    public function test_admin_can_delete_instruction(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $inst = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/instructions", [
                'source_order' => 1,
                'source_text' => 'Heat oil.',
            ])
            ->assertStatus(201)
            ->json('data.id');

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->deleteJson("/api/v1/recipes/{$r->id}/instructions/{$inst}")
            ->assertOk();

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/instructions");

        $res->assertOk();
        $this->assertCount(0, $res->json('data'));
    }

    public function test_source_has_no_delete_endpoint(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);
        $src = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/sources", [
                'source_title' => 'Test Cookbook',
                'source_url' => 'https://example.com/recipe',
            ])
            ->assertStatus(201)
            ->json('data.id');

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->deleteJson("/api/v1/recipes/{$r->id}/sources/{$src}")
            ->assertStatus(405);

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->getJson("/api/v1/recipes/{$r->id}/sources");

        $res->assertOk();
        $this->assertCount(1, $res->json('data'));
    }

    public function test_database_constraint_conflict_returns_controlled_response(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);

        Ingredient::query()->create([
            'canonical_name' => 'Lentils',
            'normalized_name' => 'lentils',
        ]);

        $res = $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson('/api/v1/ingredients', [
                'canonical_name' => 'Lentils 2',
                'normalized_name' => 'lentils',
            ]);

        $res->assertStatus(422);
        $this->assertStringNotContainsString('SQLSTATE', $res->getContent());
        $this->assertStringNotContainsString('exception', strtolower($res->getContent()));
    }

    public function test_failed_mutation_creates_no_audit_record(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);

        // Attempt to create an ingredient line with invalid quantity (range without upper bound)
        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/ingredients", [
                'source_order' => 1,
                'source_ingredient_name' => 'Lentils',
                'quantity_kind' => 'range',
                'quantity_value' => 100,
            ])
            ->assertStatus(422);

        // No audit record should exist for the failed attempt
        $auditCount = AdminActivityLog::query()
            ->where('action', 'recipe_ingredient.created')
            ->count();
        $this->assertSame(0, $auditCount);
    }

    public function test_successful_mutation_creates_audit_record(): void
    {
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $user = User::factory()->create(['role' => 'super_admin']);

        $this->actingAs($user)
            ->withSession(['mfa_verified' => true])
            ->postJson("/api/v1/recipes/{$r->id}/ingredients", [
                'source_order' => 1,
                'source_ingredient_name' => 'Lentils',
            ])
            ->assertStatus(201);

        $auditCount = AdminActivityLog::query()
            ->where('action', 'recipe_ingredient.created')
            ->count();
        $this->assertSame(1, $auditCount);
    }

    public function test_transaction_rolls_back_audit_and_data_on_controlled_exception(): void
    {
        $user = User::factory()->create(['role' => 'super_admin']);
        $r = $this->makeRecipe(['publication_status' => 'published']);

        $request = Request::create('/', 'POST');
        $request->setUserResolver(fn () => $user);

        try {
            DB::transaction(function () use ($r, $request): void {
                // Data mutation inside the transaction (mirrors controller behavior)
                $line = $r->ingredients()->create([
                    'source_order' => 1,
                    'source_ingredient_name' => 'Lentils',
                    'quantity_kind' => 'unspecified',
                ]);

                // Audit record created after data mutation (mirrors controller behavior)
                AdminActivity::record($request, 'recipe_ingredient.created', $line, [
                    'recipe_id' => $r->id,
                ]);

                // Controlled exception thrown AFTER audit, BEFORE commit
                throw new \Exception('controlled rollback after audit record');
            });
        } catch (\Exception $e) {
            $this->assertSame('controlled rollback after audit record', $e->getMessage());
        }

        // Verify both data mutation and audit record are rolled back
        $this->assertDatabaseMissing('recipe_ingredients', [
            'recipe_id' => $r->id,
            'source_ingredient_name' => 'Lentils',
        ]);
        $this->assertDatabaseMissing('admin_activity_logs', [
            'action' => 'recipe_ingredient.created',
        ]);
    }
}
