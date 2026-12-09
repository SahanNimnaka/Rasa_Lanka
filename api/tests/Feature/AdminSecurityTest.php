<?php

namespace Tests\Feature;

use App\Models\AdminRecoveryCode;
use App\Models\Permission;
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
}
