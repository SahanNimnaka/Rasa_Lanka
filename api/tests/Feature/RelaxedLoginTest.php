<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * The project's default: plain email + password sign-in for customers and
 * admins (no email-verification step, no authenticator code).
 */
class RelaxedLoginTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'security.admin_mfa_required' => false,
            'security.customer_email_verification_required' => false,
        ]);
    }

    public function test_customer_can_log_in_right_after_signing_up(): void
    {
        Notification::fake();

        $this->withHeader('Origin', 'http://localhost:5173')
            ->postJson('/api/v1/auth/register', [
                'name' => 'New Customer',
                'email' => 'new@example.com',
                'password' => 'Str0ng!Passw0rd-2026',
                'password_confirmation' => 'Str0ng!Passw0rd-2026',
            ])->assertCreated()
            ->assertJsonPath('data.email', 'new@example.com');

        Notification::assertNothingSent();
        $this->assertNotNull(User::query()->where('email', 'new@example.com')->value('email_verified_at'));

        $this->withHeader('Origin', 'http://localhost:5173')
            ->postJson('/api/v1/auth/login', [
                'email' => 'new@example.com',
                'password' => 'Str0ng!Passw0rd-2026',
            ])->assertOk()
            ->assertJsonPath('data.email', 'new@example.com');
    }

    public function test_existing_unverified_customer_can_still_log_in(): void
    {
        User::factory()->unverified()->create([
            'email' => 'old@example.com',
            'password' => Hash::make('Str0ng!Passw0rd-2026'),
        ]);

        $this->withHeader('Origin', 'http://localhost:5173')
            ->postJson('/api/v1/auth/login', [
                'email' => 'old@example.com',
                'password' => 'Str0ng!Passw0rd-2026',
            ])->assertOk();
    }

    public function test_admin_signs_in_with_password_only_and_can_use_admin_routes(): void
    {
        $admin = User::factory()->create([
            'email' => 'admin@example.test',
            'password' => Hash::make('Str0ng!Passw0rd-2026'),
        ]);
        $admin->forceFill(['role' => 'super_admin'])->save();

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@example.test',
            'password' => 'Str0ng!Passw0rd-2026',
        ])->assertOk()
            ->assertJsonPath('data.mfa_required', false)
            ->assertJsonPath('data.email', 'admin@example.test');

        $this->getJson('/api/v1/admin/me')->assertOk()->assertJsonPath('data.email', 'admin@example.test');
        $this->getJson('/api/v1/admin/dashboard/stats')->assertOk();
    }

    public function test_wrong_admin_password_is_still_rejected(): void
    {
        $admin = User::factory()->create(['email' => 'admin@example.test', 'password' => Hash::make('right-password-123')]);
        $admin->forceFill(['role' => 'super_admin'])->save();

        $this->postJson('/api/v1/admin/auth/login', ['email' => 'admin@example.test', 'password' => 'wrong-password'])
            ->assertStatus(422);
        $this->getJson('/api/v1/admin/me')->assertStatus(401);
    }
}
