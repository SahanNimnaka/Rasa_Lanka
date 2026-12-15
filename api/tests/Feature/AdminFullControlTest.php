<?php

namespace Tests\Feature;

use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminFullControlTest extends TestCase
{
    use RefreshDatabase;

    private function admin(string $role = 'super_admin', array $attributes = []): User
    {
        return User::factory()->create(['role' => $role, ...$attributes]);
    }

    private function as(User $user): static
    {
        return $this->actingAs($user)->withSession(['mfa_verified' => true]);
    }

    public function test_me_lists_every_permission_for_super_admin(): void
    {
        $permissions = $this->as($this->admin())->getJson('/api/v1/admin/me')
            ->assertOk()->json('data.permissions');

        $this->assertContains('users.manage', $permissions);
        $this->assertContains('roles.manage', $permissions);
        $this->assertContains('categories.delete', $permissions);
    }

    public function test_super_admin_can_create_edit_suspend_and_delete_users(): void
    {
        $admin = $this->admin();

        $id = $this->as($admin)->postJson('/api/v1/admin/users', [
            'name' => 'Nimal Perera',
            'email' => 'Nimal@Example.com',
            'password' => 'Passw0rd123',
            'role' => 'customer',
        ])->assertCreated()
            ->assertJsonPath('data.email', 'nimal@example.com')
            ->assertJsonPath('data.role', 'customer')
            ->json('data.id');

        $created = User::query()->findOrFail($id);
        $this->assertNull($created->email_verified_at);
        $this->assertTrue(Hash::check('Passw0rd123', $created->password));

        $this->as($admin)->patchJson("/api/v1/admin/users/{$id}", [
            'name' => 'Nimal P.',
            'account_status' => 'suspended',
            'password' => 'NewPassw0rd9',
        ])->assertOk()
            ->assertJsonPath('data.name', 'Nimal P.')
            ->assertJsonPath('data.account_status', 'suspended');
        $this->assertTrue(Hash::check('NewPassw0rd9', $created->fresh()->password));
        $this->assertNotNull($created->fresh()->suspended_at);

        $this->as($admin)->patchJson("/api/v1/admin/users/{$id}", ['role' => 'content_admin'])
            ->assertOk()->assertJsonPath('data.is_admin', true);

        $this->as($admin)->getJson('/api/v1/admin/users?type=admin')
            ->assertOk()->assertJsonCount(2, 'data');
        $this->as($admin)->getJson('/api/v1/admin/users?search=nimal')
            ->assertOk()->assertJsonCount(1, 'data');

        $this->as($admin)->deleteJson("/api/v1/admin/users/{$id}")->assertNoContent();
        $this->assertDatabaseMissing('users', ['id' => $id]);
        $this->assertDatabaseHas('admin_activity_logs', ['action' => 'user.delete', 'target_id' => (string) $id]);
    }

    public function test_admin_cannot_lock_themselves_out_or_remove_last_super_admin(): void
    {
        $admin = $this->admin();

        $this->as($admin)->deleteJson("/api/v1/admin/users/{$admin->id}")->assertUnprocessable();
        $this->as($admin)->patchJson("/api/v1/admin/users/{$admin->id}", ['role' => 'customer'])->assertUnprocessable();
        $this->as($admin)->patchJson("/api/v1/admin/users/{$admin->id}", ['account_status' => 'suspended'])->assertUnprocessable();

        $other = $this->admin('super_admin', ['account_status' => 'suspended']);
        $content = $this->admin('content_admin');
        // Only one *active* super admin exists, so the suspended one can be removed but not the active one by others.
        $this->as($admin)->deleteJson("/api/v1/admin/users/{$other->id}")->assertNoContent();
        $this->assertSame('super_admin', $admin->fresh()->role);
        $this->as($content)->patchJson("/api/v1/admin/users/{$admin->id}", ['role' => 'customer'])->assertForbidden();
    }

    public function test_only_super_admin_can_give_admin_roles(): void
    {
        $support = $this->admin('support_admin');
        $customer = User::factory()->create();

        // support_admin can view users but not manage them.
        $this->as($support)->getJson('/api/v1/admin/users')->assertOk();
        $this->as($support)->patchJson("/api/v1/admin/users/{$customer->id}", ['role' => 'super_admin'])->assertForbidden();
    }

    public function test_suspended_admin_cannot_sign_in_or_act(): void
    {
        config(['security.admin_mfa_required' => false]);
        $admin = $this->admin('content_admin', [
            'email' => 'blocked@example.com',
            'password' => Hash::make('Passw0rd123'),
            'account_status' => 'suspended',
        ]);

        $this->postJson('/api/v1/admin/auth/login', ['email' => 'blocked@example.com', 'password' => 'Passw0rd123'])
            ->assertUnprocessable();
        $this->as($admin)->getJson('/api/v1/admin/recipes')->assertForbidden();
    }

    public function test_category_crud(): void
    {
        $admin = $this->admin();

        $id = $this->as($admin)->postJson('/api/v1/admin/categories', ['name' => 'Seafood Curry'])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'seafood-curry')
            ->assertJsonPath('data.recipes_count', 0)
            ->json('data.id');

        $this->as($admin)->patchJson("/api/v1/admin/categories/{$id}", ['description' => 'Fish and prawns'])
            ->assertOk()->assertJsonPath('data.description', 'Fish and prawns');

        $this->as($admin)->deleteJson("/api/v1/admin/categories/{$id}")->assertNoContent();

        $used = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();
        Recipe::query()->create(['source_title' => 'X', 'source_category_label' => 'Brinjal', 'category_id' => $used->id]);
        $this->as($admin)->deleteJson("/api/v1/admin/categories/{$used->id}")->assertStatus(409);
    }

    public function test_roles_and_permissions_can_be_managed(): void
    {
        $admin = $this->admin();

        $this->as($admin)->getJson('/api/v1/admin/roles')
            ->assertOk()
            ->assertJsonStructure(['data' => ['roles' => [['key', 'label', 'permissions', 'users_count']], 'permissions']]);

        $this->as($admin)->patchJson('/api/v1/admin/roles/support_admin', [
            'permissions' => ['dashboard.view', 'admin.profile.view', 'customers.view', 'recipes.view'],
        ])->assertOk()->assertJsonPath('data.permissions', ['admin.profile.view', 'customers.view', 'dashboard.view', 'recipes.view']);

        $this->as($admin)->patchJson('/api/v1/admin/roles/super_admin', ['permissions' => []])->assertUnprocessable();

        $this->as($admin)->postJson('/api/v1/admin/roles', [
            'key' => 'editor', 'label' => 'Editor', 'is_admin' => true, 'permissions' => ['recipes.view'],
        ])->assertCreated();
        $this->as($admin)->deleteJson('/api/v1/admin/roles/editor')->assertNoContent();
        $this->as($admin)->deleteJson('/api/v1/admin/roles/content_admin')->assertUnprocessable();
    }

    public function test_dashboard_returns_charts_and_recent_data(): void
    {
        $admin = $this->admin();
        User::factory()->count(2)->create();

        $this->as($admin)->getJson('/api/v1/admin/dashboard/stats')
            ->assertOk()
            ->assertJsonPath('data.total_customers', 2)
            ->assertJsonPath('data.total_admins', 1)
            ->assertJsonMissingPath('data.verified_customers')
            ->assertJsonCount(14, 'data.daily_trend')
            ->assertJsonStructure(['data' => ['recipes_by_category', 'recipes_by_status', 'recent_users', 'recent_activity', 'top_saved_recipes']]);
    }

    public function test_recipe_form_can_leave_yield_basis_empty(): void
    {
        $category = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();

        $this->as($this->admin())->postJson('/api/v1/recipes', [
            'source_title' => 'Form recipe',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
            'base_servings' => null,
            'yield_basis' => null,
        ])->assertCreated()->assertJsonPath('data.yield_basis', 'unknown');
    }

    public function test_report_counts_activity_in_the_chosen_range(): void
    {
        $admin = $this->admin();
        User::factory()->count(3)->create(['created_at' => now()->subDays(2)]);
        User::factory()->create(['created_at' => now()->subDays(60)]);

        $this->as($admin)->getJson('/api/v1/admin/reports?from='.now()->subDays(6)->toDateString().'&to='.now()->toDateString())
            ->assertOk()
            ->assertJsonPath('data.totals.signups', 3)
            ->assertJsonCount(7, 'data.daily')
            ->assertJsonStructure(['data' => ['range', 'previous', 'top_viewed_recipes', 'top_saved_recipes', 'views_by_category', 'users_by_role', 'top_ingredients', 'admin_actions_by_type']]);

        $this->as($admin)->getJson('/api/v1/admin/reports?from=2026-02-10&to=2026-01-01')->assertUnprocessable();
    }

    public function test_archived_recipe_with_sources_and_steps_can_be_deleted_for_good(): void
    {
        $admin = $this->admin();
        $category = RecipeCategory::query()->where('slug', 'brinjal')->firstOrFail();
        $recipe = Recipe::query()->create(['source_title' => 'Old', 'source_category_label' => 'Brinjal', 'category_id' => $category->id]);
        $recipe->sources()->create(['source_title' => 'Book', 'source_type' => 'other']);

        $this->as($admin)->postJson("/api/v1/recipes/{$recipe->id}/instructions", ['source_order' => 1, 'source_text' => 'Fry the brinjal.'])
            ->assertCreated();

        $this->as($admin)->deleteJson("/api/v1/recipes/{$recipe->id}")->assertOk();
        $this->as($admin)->deleteJson("/api/v1/recipes/{$recipe->id}")->assertNoContent();

        $this->assertDatabaseMissing('recipes', ['id' => $recipe->id]);
        $this->assertDatabaseMissing('recipe_sources', ['recipe_id' => $recipe->id]);
        $this->assertDatabaseMissing('recipe_instructions', ['recipe_id' => $recipe->id]);
    }
}
