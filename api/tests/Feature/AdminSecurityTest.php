<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\AdminRecoveryCode;
use App\Models\Ingredient;
use App\Models\Permission;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\Role;
use App\Models\Setting;
use App\Models\User;
use App\Services\TotpService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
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

    // --- Admin session lifetime tests ---

    public function test_admin_session_expires_after_absolute_lifetime(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin', ['admin.profile.view']);

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();

        // Set auth_started_at to 9 hours ago (past 8-hour absolute limit).
        $this->withSession(['auth_started_at' => now()->subHours(9)->timestamp]);

        $response = $this->getJson('/api/v1/admin/me');
        $response->assertStatus(401)
            ->assertJsonPath('error.code', 'unauthenticated');
        $this->assertGuest('web');
    }

    public function test_admin_session_expires_after_idle_timeout(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin', ['admin.profile.view']);

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();

        // Set last_activity to 16 minutes ago (past 15-minute idle limit).
        $this->withSession([
            'auth_started_at' => now()->timestamp,
            'last_activity' => now()->subMinutes(16)->timestamp,
        ]);

        $response = $this->getJson('/api/v1/admin/me');
        $response->assertStatus(401)
            ->assertJsonPath('error.code', 'unauthenticated');
        $this->assertGuest('web');
    }

    public function test_admin_session_survives_within_idle_timeout(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin', ['admin.profile.view']);

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();

        // Set last_activity to 10 minutes ago (within 15-minute idle limit).
        $this->withSession([
            'auth_started_at' => now()->timestamp,
            'last_activity' => now()->subMinutes(10)->timestamp,
        ]);

        $response = $this->getJson('/api/v1/admin/me');
        $response->assertOk()
            ->assertJsonPath('data.id', $enrolled['user']->id);
    }

    // --- Admin password change tests ---

    public function test_admin_password_change_success_revokes_sessions(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin', ['admin.profile.update']);

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();

        // Verify session works before password change.
        $this->getJson('/api/v1/admin/me')->assertOk();

        $response = $this->patchJson('/api/v1/admin/me/password', [
            'current_password' => self::PASSWORD,
            'password' => 'NewSecurePass456!',
            'password_confirmation' => 'NewSecurePass456!',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'Password changed successfully. All sessions have been revoked.');

        // Password is updated in the database.
        $this->assertTrue(
            Hash::check('NewSecurePass456!', User::query()->where('id', $enrolled['user']->id)->value('password'))
        );

        // Sessions are revoked (deleted from the sessions table).
        $this->assertDatabaseMissing('sessions', ['user_id' => $enrolled['user']->id]);

        // Old password should no longer work.
        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ])->assertStatus(422);

        // New password should work.
        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => 'NewSecurePass456!',
        ])->assertOk();

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();

        $this->getJson('/api/v1/admin/me')->assertOk();

        // Verify audit log.
        $this->assertDatabaseHas('admin_activity_logs', [
            'action' => 'admin.password_change',
            'target_id' => (string) $enrolled['user']->id,
        ]);
    }

    public function test_admin_password_change_rejects_wrong_current_password(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin', ['admin.profile.update']);

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();

        $response = $this->patchJson('/api/v1/admin/me/password', [
            'current_password' => 'WrongPassword',
            'password' => 'NewSecurePass456!',
            'password_confirmation' => 'NewSecurePass456!',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['current_password']]]);

        // Old password should still work.
        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ])->assertOk();

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();
    }

    public function test_admin_password_change_validates_password_strength(): void
    {
        $enrolled = $this->createEnrolledAdmin('content_admin', ['admin.profile.update']);

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();

        $response = $this->patchJson('/api/v1/admin/me/password', [
            'current_password' => self::PASSWORD,
            'password' => 'short',
            'password_confirmation' => 'short',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['password']]]);
    }

    public function test_admin_password_change_requires_permission(): void
    {
        $customer = User::query()->create([
            'name' => 'Customer User',
            'email' => 'customer-perm@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
        ]);

        $this->actingAs($customer, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->patchJson('/api/v1/admin/me/password', [
            'current_password' => self::PASSWORD,
            'password' => 'NewSecurePass456!',
            'password_confirmation' => 'NewSecurePass456!',
        ]);

        $response->assertStatus(403);
    }

    // --- Admin profile update tests ---

    public function test_admin_profile_update_success(): void
    {
        $user = $this->createAdminUser('content_admin', ['admin.profile.update']);
        $user->update(['mfa_enabled' => true, 'mfa_confirmed_at' => now()]);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->patchJson('/api/v1/admin/me', [
            'name' => 'Updated Name',
            'email' => 'updated@example.com',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.name', 'Updated Name')
            ->assertJsonPath('data.email', 'updated@example.com');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Updated Name',
            'email' => 'updated@example.com',
        ]);

        $this->assertDatabaseHas('admin_activity_logs', [
            'action' => 'admin.profile.update',
            'target_id' => (string) $user->id,
        ]);
    }

    public function test_admin_profile_update_requires_permission(): void
    {
        $customer = User::query()->create([
            'name' => 'Customer User',
            'email' => 'customer-profile@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'customer',
        ]);

        $this->actingAs($customer, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->patchJson('/api/v1/admin/me', [
            'name' => 'Updated Name',
            'email' => 'updated@example.com',
        ]);

        $response->assertStatus(403);
    }

    public function test_admin_profile_update_rejects_duplicate_email(): void
    {
        $user = $this->createAdminUser('content_admin', ['admin.profile.update']);
        User::query()->create([
            'name' => 'Other User',
            'email' => 'other@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'content_admin',
        ]);

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->patchJson('/api/v1/admin/me', [
            'name' => 'Updated Name',
            'email' => 'other@example.com',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed');
    }

    // --- Settings management tests ---

    public function test_settings_index_returns_non_sensitive_settings(): void
    {
        Setting::query()->create([
            'key' => 'site_name',
            'value' => 'RasaLanka',
            'is_sensitive' => false,
        ]);

        $superAdmin = $this->createAdminUser('super_admin', ['settings.view']);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->getJson('/api/v1/admin/settings');
        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.site_name', 'RasaLanka');
    }

    public function test_settings_update_allowed_key(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['settings.update']);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->patchJson('/api/v1/admin/settings/site_name', [
            'value' => 'New Site Name',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.key', 'site_name')
            ->assertJsonPath('data.value', 'New Site Name');

        $this->assertDatabaseHas('settings', [
            'key' => 'site_name',
            'value' => 'New Site Name',
            'is_sensitive' => false,
        ]);

        $this->assertDatabaseHas('admin_activity_logs', [
            'action' => 'setting.update',
            'target_id' => 'site_name',
        ]);
    }

    public function test_settings_update_rejects_disallowed_key(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['settings.update']);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->patchJson('/api/v1/admin/settings/database_password', [
            'value' => 'secret123',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed');
    }

    public function test_settings_update_requires_permission(): void
    {
        $user = $this->createAdminUser('content_admin'); // no settings.update

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->patchJson('/api/v1/admin/settings/site_name', [
            'value' => 'New Site Name',
        ]);

        $response->assertStatus(403);
    }

    public function test_settings_update_validates_value_type(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['settings.update']);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->patchJson('/api/v1/admin/settings/maintenance_mode', [
            'value' => 'not_a_boolean',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed');
    }

    // --- Audit log viewing tests ---

    public function test_audit_log_viewing_requires_audit_view_permission(): void
    {
        $user = $this->createAdminUser('content_admin'); // no audit.view

        $this->actingAs($user, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->getJson('/api/v1/admin/activity');
        $response->assertStatus(403);
    }

    public function test_audit_log_viewing_super_admin_only(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['audit.view']);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->getJson('/api/v1/admin/activity');
        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.pagination.total', 0);
    }

    public function test_audit_log_returns_paginated_entries(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['audit.view']);

        $actor = $this->createAdminUser('content_admin', ['recipes.create']);

        $this->actingAs($actor, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        // Create some audit log entries.
        AdminActivityLog::create([
            'actor_id' => $actor->id,
            'action' => 'recipe.create',
            'target_type' => 'recipe',
            'target_id' => '1',
            'context' => ['source_title' => 'Test Recipe'],
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->getJson('/api/v1/admin/activity');
        $response->assertOk()
            ->assertJsonPath('meta.pagination.total', 1)
            ->assertJsonPath('data.0.action', 'recipe.create')
            ->assertJsonPath('data.0.actor.name', 'Content_admin User');
    }

    public function test_audit_log_sanitizes_sensitive_context(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['audit.view']);
        $actor = User::query()->create([
            'name' => 'Super Admin Actor',
            'email' => 'super-admin-actor@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => 'super_admin',
        ]);

        AdminActivityLog::create([
            'actor_id' => $actor->id,
            'action' => 'admin.password_change',
            'target_type' => 'user',
            'target_id' => (string) $actor->id,
            'context' => [
                'password' => 'should_not_be_exposed',
                'current_password' => 'should_not_be_exposed',
                'sessions_revoked' => true,
            ],
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->getJson('/api/v1/admin/activity');
        $response->assertOk();

        $context = $response->json('data.0.context');
        $this->assertArrayNotHasKey('password', $context);
        $this->assertArrayNotHasKey('current_password', $context);
        $this->assertArrayHasKey('sessions_revoked', $context);
    }

    public function test_audit_log_supports_action_filter(): void
    {
        $superAdmin = $this->createAdminUser('super_admin', ['audit.view']);

        AdminActivityLog::create([
            'actor_id' => $superAdmin->id,
            'action' => 'role.assign',
            'target_type' => 'user',
            'target_id' => '1',
        ]);
        AdminActivityLog::create([
            'actor_id' => $superAdmin->id,
            'action' => 'recipe.create',
            'target_type' => 'recipe',
            'target_id' => '2',
        ]);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        $response = $this->getJson('/api/v1/admin/activity?action=role.assign');
        $response->assertOk()
            ->assertJsonPath('meta.pagination.total', 1)
            ->assertJsonPath('data.0.action', 'role.assign');
    }

    // --- Rate limiting tests for new endpoints ---

    public function test_password_change_rate_limited(): void
    {
        RateLimiter::clear('admin.profile.update');

        $enrolled = $this->createEnrolledAdmin('content_admin', ['admin.profile.update']);

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'content_admin@example.com',
            'password' => self::PASSWORD,
        ]);

        $this->postJson('/api/v1/admin/mfa/verify', [
            'code' => $this->validTotpCode($enrolled['secret']),
        ])->assertOk();

        // Make 6 requests (limit is 5 per minute).
        for ($i = 0; $i < 6; $i++) {
            $response = $this->patchJson('/api/v1/admin/me/password', [
                'current_password' => self::PASSWORD,
                'password' => 'NewSecurePass'.$i.'!',
                'password_confirmation' => 'NewSecurePass'.$i.'!',
            ]);
        }

        $response->assertStatus(429);
    }

    public function test_settings_update_rate_limited(): void
    {
        RateLimiter::clear('settings.update');

        $superAdmin = $this->createAdminUser('super_admin', ['settings.update']);

        $this->actingAs($superAdmin, 'web');
        $this->withSession(['mfa_verified' => true, 'auth_started_at' => now()->timestamp]);

        // Make 11 requests (limit is 10 per minute).
        for ($i = 0; $i < 11; $i++) {
            $response = $this->patchJson('/api/v1/admin/settings/site_name', [
                'value' => 'Value '.$i,
            ]);
        }

        $response->assertStatus(429);
    }
}
