<?php

namespace Tests\Concerns;

use App\Models\Permission;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\Role;
use App\Models\User;

/**
 * Test helpers for Step 3 catalog tests. Permission grants are created only
 * inside tests; no grant is seeded for any real role.
 */
trait InteractsWithCatalog
{
    /**
     * @param  array<int, string>  $permissions
     */
    protected function catalogAdmin(
        array $permissions = [Permission::RECIPES_MANAGE, Permission::INGREDIENTS_MANAGE],
        string $role = 'content_admin',
    ): User {
        $this->grant($role, $permissions);

        $user = User::factory()->create();
        $user->forceFill(['role' => $role])->save();

        return $user->refresh();
    }

    /**
     * @param  array<int, string>  $permissions
     */
    protected function grant(string $role, array $permissions): void
    {
        $roleModel = Role::query()->where('key', $role)->firstOrFail();

        foreach ($permissions as $key) {
            $permission = Permission::query()->firstOrCreate(['key' => $key]);
            $roleModel->permissions()->syncWithoutDetaching([$permission->id]);
        }
    }

    protected function customer(): User
    {
        return User::factory()->create()->refresh();
    }

    /**
     * Authenticates the user through a stateful SPA session, matching the M1
     * Sanctum cookie-session model.
     */
    protected function asSessionUser(User $user): static
    {
        return $this->actingAs($user)
            ->withSession(['auth_started_at' => now()->timestamp])
            ->withHeader('Origin', 'http://localhost:5173');
    }

    protected function category(string $slug): RecipeCategory
    {
        return RecipeCategory::query()->where('slug', $slug)->firstOrFail();
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    protected function makeRecipe(array $attributes = []): Recipe
    {
        $category = $this->category($attributes['category'] ?? 'brinjal');
        unset($attributes['category']);

        return Recipe::query()->create([
            'source_title' => 'Test recipe',
            'source_category_label' => $category->name,
            'category_id' => $category->id,
            ...$attributes,
        ])->refresh();
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    protected function makePublishedRecipe(array $attributes = []): Recipe
    {
        return $this->makeRecipe([
            'publication_status' => 'published',
            'published_at' => now(),
            ...$attributes,
        ]);
    }
}
