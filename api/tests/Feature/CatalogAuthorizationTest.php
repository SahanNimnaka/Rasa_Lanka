<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

class CatalogAuthorizationTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    /**
     * @return array<int, array{0: string, 1: string}>
     */
    private function adminEndpoints(int $recipeId, int $ingredientId): array
    {
        return [
            ['GET', '/api/v1/admin/recipes'],
            ['POST', '/api/v1/admin/recipes'],
            ['GET', "/api/v1/admin/recipes/{$recipeId}"],
            ['PATCH', "/api/v1/admin/recipes/{$recipeId}"],
            ['DELETE', "/api/v1/admin/recipes/{$recipeId}"],
            ['POST', "/api/v1/admin/recipes/{$recipeId}/archive"],
            ['POST', "/api/v1/admin/recipes/{$recipeId}/ingredients"],
            ['POST', "/api/v1/admin/recipes/{$recipeId}/instructions"],
            ['POST', "/api/v1/admin/recipes/{$recipeId}/sources"],
            ['GET', '/api/v1/admin/measurement-units'],
            ['GET', '/api/v1/admin/ingredients'],
            ['POST', '/api/v1/admin/ingredients'],
            ['PATCH', "/api/v1/admin/ingredients/{$ingredientId}"],
            ['DELETE', "/api/v1/admin/ingredients/{$ingredientId}"],
        ];
    }

    public function test_unauthenticated_requests_to_admin_endpoints_return_401(): void
    {
        $recipe = $this->makeRecipe();
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Salt', 'normalized_name' => 'salt']);

        foreach ($this->adminEndpoints($recipe->id, $ingredient->id) as [$method, $uri]) {
            $this->json($method, $uri, ['source_title' => 'X'])
                ->assertUnauthorized()
                ->assertJsonPath('error.code', 'unauthenticated');
        }

        $this->assertSame('draft', $recipe->refresh()->publication_status);
        $this->assertDatabaseCount('recipes', 1);
    }

    public function test_customers_are_forbidden_from_every_admin_endpoint(): void
    {
        $customer = $this->customer();
        $recipe = $this->makeRecipe(['source_title' => 'Original']);
        $ingredient = Ingredient::query()->create(['canonical_name' => 'Salt', 'normalized_name' => 'salt']);

        foreach ($this->adminEndpoints($recipe->id, $ingredient->id) as [$method, $uri]) {
            $this->asSessionUser($customer)
                ->json($method, $uri, ['source_title' => 'Changed', 'canonical_name' => 'Changed'])
                ->assertForbidden()
                ->assertJsonPath('success', false)
                ->assertJsonPath('error.code', 'forbidden');
        }

        $this->assertSame('Original', $recipe->refresh()->source_title);
        $this->assertDatabaseHas('ingredients', ['id' => $ingredient->id, 'canonical_name' => 'Salt']);
        $this->assertDatabaseCount('recipes', 1);
        $this->assertDatabaseCount('admin_activity_logs', 0);
    }

    public function test_admin_roles_without_an_explicit_grant_are_denied_by_default(): void
    {
        foreach (['super_admin', 'content_admin', 'support_admin'] as $role) {
            $user = User::factory()->create();
            $user->forceFill(['role' => $role])->save();

            $this->asSessionUser($user->refresh())->getJson('/api/v1/admin/recipes')->assertForbidden();
            $this->asSessionUser($user)->getJson('/api/v1/admin/ingredients')->assertForbidden();
        }

        $this->assertDatabaseCount('role_permissions', 0);
    }

    public function test_a_permission_granted_to_the_customer_role_never_authorizes_customers(): void
    {
        $this->grant('customer', [Permission::RECIPES_MANAGE, Permission::INGREDIENTS_MANAGE]);

        $this->asSessionUser($this->customer())
            ->postJson('/api/v1/admin/ingredients', ['canonical_name' => 'Salt'])
            ->assertForbidden();

        $this->assertDatabaseCount('ingredients', 0);
    }

    public function test_suspended_admin_accounts_are_denied(): void
    {
        $admin = $this->catalogAdmin();
        $admin->forceFill(['account_status' => 'suspended', 'suspended_at' => now()])->save();

        $this->asSessionUser($admin->refresh())->getJson('/api/v1/admin/recipes')->assertForbidden();
    }

    public function test_recipe_and_ingredient_permissions_are_separate(): void
    {
        $recipeEditor = $this->catalogAdmin([Permission::RECIPES_MANAGE], 'content_admin');
        $ingredientEditor = $this->catalogAdmin([Permission::INGREDIENTS_MANAGE], 'super_admin');

        $this->asSessionUser($recipeEditor)->getJson('/api/v1/admin/recipes')->assertOk();
        $this->asSessionUser($recipeEditor)->getJson('/api/v1/admin/ingredients')->assertForbidden();

        $this->asSessionUser($ingredientEditor)->getJson('/api/v1/admin/ingredients')->assertOk();
        $this->asSessionUser($ingredientEditor)->getJson('/api/v1/admin/recipes')->assertForbidden();
    }

    public function test_admin_endpoints_require_a_session_with_an_authentication_time(): void
    {
        $admin = $this->catalogAdmin();

        $this->actingAs($admin)
            ->withHeader('Origin', 'http://localhost:5173')
            ->getJson('/api/v1/admin/recipes')
            ->assertUnauthorized();

        $this->actingAs($admin)
            ->withSession(['auth_started_at' => now()->subHours(8)->timestamp])
            ->withHeader('Origin', 'http://localhost:5173')
            ->getJson('/api/v1/admin/recipes')
            ->assertUnauthorized();
    }

    public function test_bearer_tokens_cannot_access_admin_endpoints(): void
    {
        $admin = $this->catalogAdmin();
        $plain = Str::random(40);
        $token = PersonalAccessToken::forceCreate([
            'tokenable_type' => $admin->getMorphClass(),
            'tokenable_id' => $admin->getKey(),
            'name' => 'catalog-bearer-test',
            'token' => hash('sha256', $plain),
            'abilities' => ['*'],
        ]);

        $this->withToken($token->getKey().'|'.$plain)
            ->getJson('/api/v1/admin/recipes')
            ->assertUnauthorized();
    }

    public function test_public_catalog_reads_need_no_authentication_and_m1_auth_still_works(): void
    {
        $this->getJson('/api/v1/categories')->assertOk();
        $this->getJson('/api/v1/recipes')->assertOk();

        $customer = $this->customer();
        $this->asSessionUser($customer)->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.role', 'customer');
        $this->asSessionUser($customer)->getJson('/api/v1/recipes')->assertOk();
    }
}
