<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerPantryApiTest extends TestCase
{
    use RefreshDatabase;

    private function authAs(User $user): string
    {
        return $user->createToken('test')->plainTextToken;
    }

    private function createIngredient(array $attributes = []): Ingredient
    {
        return Ingredient::query()->create(array_merge([
            'canonical_name' => 'Test Ingredient',
            'normalized_name' => 'test ingredient',
            'status' => 'active',
        ], $attributes));
    }

    public function test_ingredient_resource_includes_name_field(): void
    {
        $user = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);

        $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '2.5',
                'unit' => 'piece',
            ])
            ->assertCreated()
            ->assertJsonPath('data.ingredient.id', $ingredient->id)
            ->assertJsonPath('data.ingredient.name', 'Test Ingredient')
            ->assertJsonPath('data.ingredient.canonical_name', 'Test Ingredient')
            ->assertJsonPath('data.ingredient.normalized_name', 'test ingredient');
    }

    public function test_pantry_entry_can_be_updated(): void
    {
        $user = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);

        $createResponse = $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '2.0',
                'unit' => 'piece',
            ])
            ->assertCreated();

        $entryId = $createResponse->json('data.id');

        $this->withToken($token)
            ->patchJson("/api/v1/me/ingredients/$entryId", [
                'quantity' => '3.5',
                'unit' => 'kg',
            ])
            ->assertOk()
            ->assertJsonPath('data.quantity', '3.5000')
            ->assertJsonPath('data.unit', 'kg');
    }

    public function test_pantry_entry_can_be_updated_with_quantity_only(): void
    {
        $user = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);

        $createResponse = $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '2.0',
                'unit' => 'piece',
            ])
            ->assertCreated();

        $entryId = $createResponse->json('data.id');

        $this->withToken($token)
            ->patchJson("/api/v1/me/ingredients/$entryId", [
                'quantity' => '5.0',
            ])
            ->assertOk()
            ->assertJsonPath('data.quantity', '5.0000')
            ->assertJsonPath('data.unit', 'piece');
    }

    public function test_pantry_entry_rejects_zero_quantity(): void
    {
        $user = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);

        $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '0',
                'unit' => 'piece',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed');
    }

    public function test_pantry_entry_rejects_negative_quantity(): void
    {
        $user = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);

        $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '-1.5',
                'unit' => 'piece',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed');
    }

    public function test_pantry_update_rejects_zero_quantity(): void
    {
        $user = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);

        $createResponse = $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '2.0',
                'unit' => 'piece',
            ])
            ->assertCreated();

        $entryId = $createResponse->json('data.id');

        $this->withToken($token)
            ->patchJson("/api/v1/me/ingredients/$entryId", [
                'quantity' => '0',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed');
    }

    public function test_customer_cannot_update_another_users_pantry_entry(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);
        $otherToken = $this->authAs($otherUser);

        $createResponse = $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '2.0',
                'unit' => 'piece',
            ])
            ->assertCreated();

        $entryId = $createResponse->json('data.id');

        $this->withToken($otherToken)
            ->patchJson("/api/v1/me/ingredients/$entryId", [
                'quantity' => '99.0',
            ])
            ->assertForbidden()
            ->assertJsonPath('error.code', 'forbidden');
    }

    public function test_customer_cannot_delete_another_users_pantry_entry(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);
        $otherToken = $this->authAs($otherUser);

        $createResponse = $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '2.0',
                'unit' => 'piece',
            ])
            ->assertCreated();

        $entryId = $createResponse->json('data.id');

        $this->withToken($otherToken)
            ->deleteJson("/api/v1/me/ingredients/$entryId")
            ->assertForbidden()
            ->assertJsonPath('error.code', 'forbidden');
    }

    public function test_pantry_list_returns_only_own_entries(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $ingredient = $this->createIngredient();
        $token = $this->authAs($user);
        $otherToken = $this->authAs($otherUser);

        $this->withToken($otherToken)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '5.0',
                'unit' => 'piece',
            ])
            ->assertCreated();

        $this->withToken($token)
            ->postJson('/api/v1/me/ingredients', [
                'ingredient_id' => $ingredient->id,
                'quantity' => '2.0',
                'unit' => 'piece',
            ])
            ->assertCreated();

        $response = $this->withToken($token)
            ->getJson('/api/v1/me/ingredients')
            ->assertOk();

        $this->assertCount(1, $response->json('data'));
    }
}
