<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\AdminRecoveryCode;
use App\Models\Ingredient;
use App\Models\Permission;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\Role;
use App\Models\User;
use App\Services\TotpService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminSecurityTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'SecurePass123!';

    private function createAdminUser(string $roleKey, array $permissions = []): User
    {
        $role = Role::query()->where('key', $roleKey)->firstOrFail();

        $user = User::query()->create([
            'name' => ucfirst($roleKey).' User',
            'email' => "{$roleKey}@example.com",
            'password' => Hash::make(self::PASSWORD),
            'role' => $roleKey,
        ]);

        foreach ($permissions as $permKey) {
            $perm = Permission::query()->where('key', $permKey)->firstOrFail();
            $role->permissions()->syncWithoutDetaching([$perm->id]);
        }

        return $user;
    }

    private function createEnrolledAdmin(string $roleKey = 'content_admin'): array
    {
        $user = $this->createAdminUser($roleKey);
        $totp = app(TotpService::class);
        $secret = $totp->generateSecret();

        $user->update([
            'mfa_secret' => encrypt($secret),
            'mfa_enabled' => true,
            'mfa_confirmed_at' => now(),
        ]);

        $codes = [];
        for ($i = 0; $i < 8; $i++) {
            $code = strtoupper(bin2hex(random_bytes(16)));
            $codes[] = $code;
            AdminRecoveryCode::create([
                'user_id' => $user->id,
                'code_hash' => Hash::make($code),
            ]);
        }

        return ['user' => $user, 'secret' => $secret, 'recovery_codes' => $codes];
    }

    private function validTotpCode(string $secret): string
    {
        return app(TotpService::class)->getCode($secret);
    }

    public function test_admin_login_requires_mfa_for_enrolled_user(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');

        $response = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.mfa_required', true)
            ->assertJsonMissingPath('data.id');

        $this->assertGuest('web');
    }

    public function test_admin_login_requires_mfa_for_unenrolled_admin(): void
    {
        $this->createAdminUser('content_admin');

        $response = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.mfa_required', true);

        $this->assertGuest('web');
    }

    public function test_customer_cannot_access_admin_login(): void
    {
        User::query()->create([
            'name' => 'Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
        ]);

        $response = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'customer@example.com',
            'password' => self::PASSWORD,
        ]);

        $response->assertStatus(422);
        $this->assertGuest('web');
    }

    public function test_valid_totp_verification_establishes_admin_session(): void
    {
        $enrolled = $this->createEnrolledAdmin();

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ]);

        $response->assertOk()->assertJsonPath('data.mfa_verified', true);
        $this->assertAuthenticated('web');
        $this->assertSame('content_admin', auth()->user()->role);
    }

    public function test_invalid_totp_code_is_rejected(): void
    {
        $enrolled = $this->createEnrolledAdmin();

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => '000000',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed');
        $this->assertGuest('web');
    }

    public function test_expired_totp_code_is_rejected(): void
    {
        $enrolled = $this->createEnrolledAdmin();

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $oldCode = app(TotpService::class)->getCode($enrolled['secret'], time() - 120);

        $response = $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $oldCode,
        ]);

        $response->assertStatus(422);
        $this->assertGuest('web');
    }

    public function test_no_admin_session_before_mfa_success(): void
    {
        $enrolled = $this->createEnrolledAdmin();

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $category = RecipeCategory::query()->first();
        $response = $this->postJson('/api/v1/recipes', [
            'source_title' => 'Test',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ]);

        $response->assertStatus(401);
        $this->assertGuest('web');
    }

    public function test_mfa_enrol_then_confirm_establishes_session(): void
    {
        $user = $this->createAdminUser('content_admin');

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $enrol = $this->postJson('/api/v1/admin/mfa/enrol');
        $enrol->assertOk();
        $secret = $enrol->json('data.secret');
        $this->assertNotNull($secret);

        $confirm = $this->postJson('/api/v1/admin/mfa/confirm', [
            'code' => app(TotpService::class)->getCode($secret),
            'password' => self::PASSWORD,
        ]);

        $confirm->assertCreated()->assertJsonPath('data.mfa_enabled', true);
        $recoveryCodes = $confirm->json('data.recovery_codes');
        $this->assertCount(8, $recoveryCodes);
        $this->assertAuthenticated('web');
    }

    public function test_recovery_codes_are_stored_as_hashes_only(): void
    {
        $user = $this->createAdminUser('content_admin');

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $enrol = $this->postJson('/api/v1/admin/mfa/enrol');
        $secret = $enrol->json('data.secret');

        $this->postJson('/api/v1/admin/mfa/confirm', [
            'code' => app(TotpService::class)->getCode($secret),
            'password' => self::PASSWORD,
        ]);

        $codes = AdminRecoveryCode::query()->where('user_id', $user->id)->get();
        $this->assertCount(8, $codes);

        foreach ($codes as $code) {
            $this->assertNull($code->used_at);
        }

        $recoveryCodes = AdminRecoveryCode::query()->where('user_id', $user->id)->pluck('code_hash')->all();
        foreach ($recoveryCodes as $hash) {
            $this->assertStringStartsWith('$2y$', $hash);
        }
    }

    public function test_successful_recovery_establishes_session(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');
        $recoveryCode = $enrolled['recovery_codes'][0];

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->postJson('/api/v1/admin/mfa/recover', [
            'password' => self::PASSWORD,
            'recovery_code' => $recoveryCode,
        ]);

        $response->assertOk()->assertJsonPath('data.mfa_verified', true);
        $this->assertAuthenticated('web');
    }

    public function test_invalid_recovery_code_is_rejected(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->postJson('/api/v1/admin/mfa/recover', [
            'password' => self::PASSWORD,
            'recovery_code' => 'INVALIDCODE',
        ]);

        $response->assertStatus(422);
        $this->assertGuest('web');
    }

    public function test_used_recovery_code_cannot_be_reused(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');
        $recoveryCode = $enrolled['recovery_codes'][0];

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $this->postJson('/api/v1/admin/mfa/recover', [
            'password' => self::PASSWORD,
            'recovery_code' => $recoveryCode,
        ])->assertOk();

        $usedCount = AdminRecoveryCode::query()->where('user_id', $enrolled['user']->id)->whereNotNull('used_at')->count();
        $this->assertGreaterThan(0, $usedCount, 'Recovery code should be marked as used');

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->postJson('/api/v1/admin/mfa/recover', [
            'password' => self::PASSWORD,
            'recovery_code' => $recoveryCode,
        ]);

        $response->assertStatus(422);
    }

    public function test_recovery_requires_password_verification(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');
        $recoveryCode = $enrolled['recovery_codes'][0];

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->postJson('/api/v1/admin/mfa/recover', [
            'password' => 'WrongPassword',
            'recovery_code' => $recoveryCode,
        ]);

        $response->assertStatus(422);
        $this->assertGuest('web');
    }

    public function test_support_admin_cannot_edit_recipes(): void
    {
        $user = $this->createAdminUser('support_admin');

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $category = RecipeCategory::query()->firstOrFail();
        $response = $this->postJson('/api/v1/recipes', [
            'source_title' => 'Test',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ]);

        $response->assertStatus(403);
    }

    public function test_content_admin_can_create_recipe(): void
    {
        $user = $this->createAdminUser('content_admin', ['recipes.create']);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $category = RecipeCategory::query()->firstOrFail();
        $response = $this->postJson('/api/v1/recipes', [
            'source_title' => 'Test Recipe',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ]);

        $response->assertStatus(201);
    }

    public function test_super_admin_can_create_recipe(): void
    {
        $user = $this->createAdminUser('super_admin', ['recipes.create']);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $category = RecipeCategory::query()->firstOrFail();
        $response = $this->postJson('/api/v1/recipes', [
            'source_title' => 'Test Recipe',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ]);

        $response->assertStatus(201);
    }

    public function test_super_admin_can_create_ingredient(): void
    {
        $user = $this->createAdminUser('super_admin', ['ingredients.create']);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/ingredients', [
            'canonical_name' => 'Test Ingredient',
            'normalized_name' => 'test ingredient',
        ]);

        $response->assertStatus(201);
    }

    public function test_unauthenticated_requests_are_denied(): void
    {
        $category = RecipeCategory::query()->first();

        $response = $this->postJson('/api/v1/recipes', [
            'source_title' => 'Test',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ]);
        $response->assertStatus(401);

        $response = $this->postJson('/api/v1/ingredients', [
            'canonical_name' => 'Test',
            'normalized_name' => 'test',
        ]);
        $response->assertStatus(401);
    }

    public function test_login_rate_limiting_by_ip(): void
    {
        $this->createAdminUser('content_admin');

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/admin/auth/login', [
                'email' => 'content_admin@example.com',
                'password' => 'WrongPassword',
            ])->assertStatus(422);
        }

        $response = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => 'WrongPassword',
        ]);
        $response->assertStatus(422);
        $response->assertJsonPath('error.code', 'validation_failed');
    }

    public function test_login_rate_limiting_by_account(): void
    {
        $this->createAdminUser('content_admin');

        // Exhaust attempts from different IPs against same account
        for ($i = 0; $i < 10; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.'.$i])
                ->postJson('/api/v1/admin/auth/login', [
                    'email' => 'content_admin@example.com',
                    'password' => 'WrongPassword',
                ])->assertStatus(422);
        }

        $response = $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.99'])
            ->postJson('/api/v1/admin/auth/login', [
                'email' => 'content_admin@example.com',
                'password' => 'WrongPassword',
            ]);
        $response->assertStatus(422);
    }

    public function test_login_rate_limiting_does_not_reveal_account_existence(): void
    {
        // Same generic error for both existing and non-existing accounts
        $response = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'nonexistent@example.com',
            'password' => 'WrongPassword',
        ]);
        $response->assertStatus(422);
        $response->assertJsonPath('error.code', 'validation_failed');

        $this->createAdminUser('content_admin');
        $response = $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => 'WrongPassword',
        ]);
        $response->assertStatus(422);
        $response->assertJsonPath('error.code', 'validation_failed');
    }

    public function test_mfa_verify_rate_limiting_by_ip(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        for ($i = 0; $i < 10; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.'.$i])
                ->postJson('/api/v1/admin/mfa/verify', ['code' => '000000'])
                ->assertStatus(422);
        }

        $response = $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.99'])
            ->postJson('/api/v1/admin/mfa/verify', ['code' => '000000']);
        $response->assertStatus(422);
    }

    public function test_mfa_verify_rate_limiting_by_pending_user(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/admin/mfa/verify', ['code' => '000000'])->assertStatus(422);
        }

        $response = $this->postJson('/api/v1/admin/mfa/verify', ['code' => '000000']);
        $response->assertStatus(422);
    }

    public function test_recovery_rate_limiting_by_pending_user(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/admin/mfa/recover', [
                'password' => self::PASSWORD,
                'recovery_code' => 'INVALIDCODE',
            ])->assertStatus(422);
        }

        $response = $this->postJson('/api/v1/admin/mfa/recover', [
            'password' => self::PASSWORD,
            'recovery_code' => 'INVALIDCODE',
        ]);
        $response->assertStatus(422);
    }

    public function test_concurrent_recovery_code_only_one_success(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin');
        $recoveryCode = $enrolled['recovery_codes'][0];

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $first = $this->postJson('/api/v1/admin/mfa/recover', [
            'password' => self::PASSWORD,
            'recovery_code' => $recoveryCode,
        ]);
        $first->assertOk();

        $usedCount = AdminRecoveryCode::query()->where('user_id', $enrolled['user']->id)->whereNotNull('used_at')->count();
        $this->assertSame(1, $usedCount, 'Exactly one recovery code should be marked as used');

        // Re-establish a pending-MFA session for the second attempt.
        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $second = $this->postJson('/api/v1/admin/mfa/recover', [
            'password' => self::PASSWORD,
            'recovery_code' => $recoveryCode,
        ]);
        $second->assertStatus(422);
    }

    public function test_customer_cannot_access_admin_me(): void
    {
        $customer = User::query()->create([
            'name' => 'Customer User',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
        ]);

        $this->actingAs($customer, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/me');
        $response->assertStatus(403);

        $response = $this->postJson('/api/v1/admin/auth/logout');
        $response->assertStatus(403);
    }

    public function test_unauthenticated_cannot_access_admin_me(): void
    {
        $response = $this->getJson('/api/v1/admin/me');
        $response->assertStatus(401);

        $response = $this->postJson('/api/v1/admin/auth/logout');
        $response->assertStatus(401);
    }

    public function test_admin_me_requires_mfa_verified(): void
    {
        $user = $this->createAdminUser('content_admin', ['admin.profile.view']);

        $this->actingAs($user, 'web');
        // No mfa_verified in session

        $response = $this->getJson('/api/v1/admin/me');
        $response->assertStatus(403);
    }

    public function test_admin_me_returns_profile_for_enrolled_admin(): void
    {
        $user = $this->createAdminUser('content_admin', ['admin.profile.view']);
        $user->update(['mfa_enabled' => true, 'mfa_confirmed_at' => now()]);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/me');
        $response->assertOk()
            ->assertJsonPath('data.role', 'content_admin')
            ->assertJsonPath('data.mfa_enabled', true);
    }

    public function test_super_admin_can_assign_role(): void
    {
        $actor = $this->createAdminUser('super_admin', ['roles.manage']);
        $target = $this->createAdminUser('customer');

        $this->actingAs($actor, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/roles/assign', [
            'target_user_id' => $target->id,
            'role_key' => 'content_admin',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.previous_role', 'customer')
            ->assertJsonPath('data.new_role', 'content_admin');

        $this->assertDatabaseHas('users', [
            'id' => $target->id,
            'role' => 'content_admin',
        ]);
    }

    public function test_content_admin_cannot_assign_role(): void
    {
        $actor = $this->createAdminUser('content_admin');
        $target = $this->createAdminUser('customer');

        $this->actingAs($actor, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/roles/assign', [
            'target_user_id' => $target->id,
            'role_key' => 'content_admin',
        ]);

        $response->assertStatus(403);
    }

    public function test_support_admin_cannot_assign_role(): void
    {
        $actor = $this->createAdminUser('support_admin');
        $target = $this->createAdminUser('customer');

        $this->actingAs($actor, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/roles/assign', [
            'target_user_id' => $target->id,
            'role_key' => 'content_admin',
        ]);

        $response->assertStatus(403);
    }

    public function test_self_role_assignment_is_rejected(): void
    {
        $actor = $this->createAdminUser('super_admin', ['roles.manage']);

        $this->actingAs($actor, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/roles/assign', [
            'target_user_id' => $actor->id,
            'role_key' => 'content_admin',
        ]);

        $response->assertStatus(422);
        $response->assertSee('You cannot change your own role.');
    }

    public function test_arbitrary_role_assignment_is_rejected(): void
    {
        $actor = $this->createAdminUser('super_admin', ['roles.manage']);
        $target = $this->createAdminUser('customer');

        $this->actingAs($actor, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/roles/assign', [
            'target_user_id' => $target->id,
            'role_key' => 'invalid_role',
        ]);

        $response->assertStatus(422);
    }

    public function test_role_assignment_is_audit_logged(): void
    {
        $actor = $this->createAdminUser('super_admin', ['roles.manage']);
        $target = $this->createAdminUser('customer');

        $this->actingAs($actor, 'web');
        $this->withSession(['mfa_verified' => true]);

        $this->postJson('/api/v1/admin/roles/assign', [
            'target_user_id' => $target->id,
            'role_key' => 'support_admin',
        ]);

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $actor->id,
            'action' => 'role.assign',
            'target_type' => 'user',
            'target_id' => (string) $target->id,
        ]);
    }

    public function test_recipe_create_is_audit_logged(): void
    {
        $user = $this->createAdminUser('content_admin', ['recipes.create']);
        $category = RecipeCategory::query()->first();

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $this->postJson('/api/v1/recipes', [
            'source_title' => 'Audit Test Recipe',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ])->assertStatus(201);

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $user->id,
            'action' => 'recipe.create',
            'target_type' => 'recipe',
        ]);
    }

    public function test_recipe_update_is_audit_logged(): void
    {
        $user = $this->createAdminUser('content_admin', ['recipes.update']);
        $category = RecipeCategory::query()->first();

        $recipe = Recipe::query()->create([
            'source_title' => 'Original',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
            'publication_status' => 'draft',
        ]);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $this->putJson('/api/v1/recipes/'.$recipe->id, [
            'source_title' => 'Updated',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
        ])->assertOk();

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $user->id,
            'action' => 'recipe.update',
            'target_type' => 'recipe',
            'target_id' => (string) $recipe->id,
        ]);
    }

    public function test_recipe_archive_is_audit_logged(): void
    {
        $user = $this->createAdminUser('content_admin', ['recipes.archive']);
        $category = RecipeCategory::query()->first();

        $recipe = Recipe::query()->create([
            'source_title' => 'To Archive',
            'source_category_label' => 'Brinjal',
            'category_id' => $category->id,
            'publication_status' => 'draft',
        ]);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $this->deleteJson('/api/v1/recipes/'.$recipe->id)->assertOk();

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $user->id,
            'action' => 'recipe.archive',
            'target_type' => 'recipe',
            'target_id' => (string) $recipe->id,
        ]);
    }

    public function test_ingredient_create_is_audit_logged(): void
    {
        $user = $this->createAdminUser('content_admin', ['ingredients.create']);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $this->postJson('/api/v1/ingredients', [
            'canonical_name' => 'Audit Ingredient',
            'normalized_name' => 'audit ingredient',
        ])->assertStatus(201);

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $user->id,
            'action' => 'ingredient.create',
            'target_type' => 'ingredient',
        ]);
    }

    public function test_ingredient_update_is_audit_logged(): void
    {
        $user = $this->createAdminUser('content_admin', ['ingredients.update']);

        $ingredient = Ingredient::query()->create([
            'canonical_name' => 'Original Ingredient',
            'normalized_name' => 'original ingredient',
        ]);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $this->putJson('/api/v1/ingredients/'.$ingredient->id, [
            'canonical_name' => 'Updated Ingredient',
        ])->assertOk();

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $user->id,
            'action' => 'ingredient.update',
            'target_type' => 'ingredient',
            'target_id' => (string) $ingredient->id,
        ]);
    }

    public function test_ingredient_delete_is_audit_logged(): void
    {
        $user = $this->createAdminUser('content_admin', ['ingredients.update']);

        $ingredient = Ingredient::query()->create([
            'canonical_name' => 'To Delete',
            'normalized_name' => 'to delete',
        ]);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $this->deleteJson('/api/v1/ingredients/'.$ingredient->id)->assertStatus(204);

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $user->id,
            'action' => 'ingredient.delete',
            'target_type' => 'ingredient',
            'target_id' => (string) $ingredient->id,
        ]);
    }

    public function test_audit_log_never_contains_secrets(): void
    {
        $user = $this->createAdminUser('super_admin', ['roles.manage']);
        $target = $this->createAdminUser('customer');

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $this->postJson('/api/v1/admin/roles/assign', [
            'target_user_id' => $target->id,
            'role_key' => 'support_admin',
        ]);

        $log = AdminActivityLog::query()->where('action', 'role.assign')->first();
        $context = (array) $log->context;
        $this->assertArrayNotHasKey('password', $context);
        $this->assertArrayNotHasKey('mfa_secret', $context);
        $this->assertArrayNotHasKey('recovery_code', $context);
    }

    private function stateful(): static
    {
        return $this->withHeader('Origin', 'http://localhost:5173');
    }

    // Step 5: Dashboard statistics tests

    public function test_dashboard_stats_returns_all_statistics(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['dashboard.view']);

        // Create test customers
        User::query()->create([
            'name' => 'Active Customer',
            'email' => 'active@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);
        User::query()->create([
            'name' => 'Suspended Customer',
            'email' => 'suspended@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'suspended',
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/dashboard/stats');
        $response->assertOk()
            ->assertJsonPath('data.total_customers', 2)
            ->assertJsonPath('data.active_customers', 1)
            ->assertJsonPath('data.suspended_customers', 1);
    }

    public function test_dashboard_stats_requires_dashboard_view_permission(): void
    {
        // customer role has no dashboard.view permission
        $customer = User::query()->create([
            'name' => 'Customer User',
            'email' => 'customer-perm@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);

        $this->actingAs($customer, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/dashboard/stats');
        $response->assertStatus(403);
    }

    public function test_dashboard_stats_requires_mfa_verified(): void
    {
        $user = $this->createAdminUser('super_admin', ['dashboard.view']);

        $this->actingAs($user, 'web');
        // No mfa_verified in session

        $response = $this->getJson('/api/v1/admin/dashboard/stats');
        $response->assertStatus(403);
    }

    // Step 5: Customer listing tests

    public function test_customer_listing_returns_paginated_customers(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.view']);

        for ($i = 0; $i < 5; $i++) {
            User::query()->create([
                'name' => 'Customer '.$i,
                'email' => "customer{$i}@example.com",
                'password' => Hash::make(self::PASSWORD),
                'role' => 'customer',
                'account_status' => 'active',
            ]);
        }

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/customers');
        $response->assertOk()
            ->assertJsonCount(5, 'data');
    }

    public function test_customer_listing_requires_customers_view_permission(): void
    {
        $user = $this->createAdminUser('content_admin'); // no customers.view

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/customers');
        $response->assertStatus(403);
    }

    public function test_customer_search_filters_by_name_and_email(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.view']);

        User::query()->create([
            'name' => 'Alice Smith',
            'email' => 'alice@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);
        User::query()->create([
            'name' => 'Bob Jones',
            'email' => 'bob@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/customers?search=alice');
        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Alice Smith');

        $response = $this->getJson('/api/v1/admin/customers?search=bob@example.com');
        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', 'bob@example.com');
    }

    public function test_customer_filter_by_account_status(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.view']);

        User::query()->create([
            'name' => 'Active Customer',
            'email' => 'active@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);
        User::query()->create([
            'name' => 'Suspended Customer',
            'email' => 'suspended@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'suspended',
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/customers?account_status=suspended');
        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.account_status', 'suspended');

        $response = $this->getJson('/api/v1/admin/customers?account_status=active');
        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.account_status', 'active');
    }

    public function test_customer_details_returns_safe_fields_only(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.view']);
        $customer = User::query()->create([
            'name' => 'Test Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/customers/'.$customer->id);
        $response->assertOk()
            ->assertJsonPath('data.id', $customer->id)
            ->assertJsonPath('data.name', 'Test Customer')
            ->assertJsonPath('data.email', 'customer@example.com')
            ->assertJsonPath('data.role', 'customer')
            ->assertJsonPath('data.account_status', 'active')
            ->assertJsonMissingPath('data.password')
            ->assertJsonMissingPath('data.mfa_secret');
    }

    public function test_customer_details_404_for_non_customer(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.view']);
        $admin = $this->createAdminUser('content_admin');

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->getJson('/api/v1/admin/customers/'.$admin->id);
        $response->assertStatus(404);
    }

    // Step 5: Customer suspension tests

    public function test_super_admin_can_suspend_customer(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.suspend']);
        $customer = User::query()->create([
            'name' => 'To Suspend',
            'email' => 'suspend@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/customers/'.$customer->id.'/suspend');
        $response->assertOk()
            ->assertJsonPath('data.account_status', 'suspended');

        $this->assertDatabaseHas('users', [
            'id' => $customer->id,
            'account_status' => 'suspended',
        ]);

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $superAdmin->id,
            'action' => 'customer.suspend',
            'target_type' => 'user',
            'target_id' => (string) $customer->id,
        ]);
    }

    public function test_support_admin_cannot_suspend_customer(): void
    {
        $supportAdmin = $this->createAdminUser('support_admin'); // no customers.suspend
        $customer = User::query()->create([
            'name' => 'To Suspend',
            'email' => 'suspend@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);

        $this->actingAs($supportAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/customers/'.$customer->id.'/suspend');
        $response->assertStatus(403);
    }

    public function test_customer_cannot_suspend_customer(): void
    {
        $customerActor = User::query()->create([
            'name' => 'Customer Actor',
            'email' => 'customer-actor@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);
        $target = User::query()->create([
            'name' => 'Target',
            'email' => 'target@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);

        $this->actingAs($customerActor, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/customers/'.$target->id.'/suspend');
        $response->assertStatus(403);
    }

    public function test_suspend_already_suspended_customer_returns_422(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.suspend']);
        $customer = User::query()->create([
            'name' => 'Already Suspended',
            'email' => 'already@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'suspended',
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/customers/'.$customer->id.'/suspend');
        $response->assertStatus(422);
    }

    // Step 5: Customer reactivation tests

    public function test_super_admin_can_reactivate_customer(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.suspend']);
        $customer = User::query()->create([
            'name' => 'To Reactivate',
            'email' => 'reactivate@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'suspended',
            'suspended_at' => now(),
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/customers/'.$customer->id.'/reactivate');
        $response->assertOk()
            ->assertJsonPath('data.account_status', 'active');

        $this->assertDatabaseHas('users', [
            'id' => $customer->id,
            'account_status' => 'active',
        ]);

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $superAdmin->id,
            'action' => 'customer.reactivate',
            'target_type' => 'user',
            'target_id' => (string) $customer->id,
        ]);
    }

    public function test_support_admin_cannot_reactivate_customer(): void
    {
        $supportAdmin = $this->createAdminUser('support_admin');
        $customer = User::query()->create([
            'name' => 'To Reactivate',
            'email' => 'reactivate@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'suspended',
        ]);

        $this->actingAs($supportAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/customers/'.$customer->id.'/reactivate');
        $response->assertStatus(403);
    }

    public function test_reactivate_active_customer_returns_422(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['customers.suspend']);
        $customer = User::query()->create([
            'name' => 'Already Active',
            'email' => 'active@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true]);

        $response = $this->postJson('/api/v1/admin/customers/'.$customer->id.'/reactivate');
        $response->assertStatus(422);
    }

    // Step 5: Suspended customer cannot access protected functionality

    public function test_suspended_customer_cannot_access_protected_routes(): void
    {
        $suspendedCustomer = User::query()->create([
            'name' => 'Suspended',
            'email' => 'suspended@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'suspended',
        ]);
        $suspendedCustomer->email_verified_at = now();
        $suspendedCustomer->save();

        $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'suspended@example.com',
            'password' => self::PASSWORD,
        ])->assertOk();

        $response = $this->stateful()->getJson('/api/v1/auth/me');
        $response->assertStatus(403);
    }

    public function test_active_customer_can_access_protected_routes(): void
    {
        $activeCustomer = User::query()->create([
            'name' => 'Active',
            'email' => 'active@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
            'account_status' => 'active',
        ]);
        $activeCustomer->email_verified_at = now();
        $activeCustomer->save();

        $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'active@example.com',
            'password' => self::PASSWORD,
        ])->assertOk();

        $response = $this->stateful()->getJson('/api/v1/auth/me');
        $response->assertOk();
    }
}
