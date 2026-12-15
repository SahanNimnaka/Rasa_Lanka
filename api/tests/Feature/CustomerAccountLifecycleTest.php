<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class CustomerAccountLifecycleTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'Password123';

    public function test_registration_creates_unverified_user_that_can_log_in(): void
    {
        $response = $this->stateful()->postJson('/api/v1/auth/register', [
            'name' => 'Sahan Perera',
            'email' => 'sahan@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.email', 'sahan@example.com')
            ->assertJsonPath('data.email_verified_at', null)
            ->assertJsonPath('meta.api_version', 'v1');

        $user = User::query()->where('email', 'sahan@example.com')->firstOrFail();
        $this->assertNull($user->email_verified_at);
        $this->assertGuest('web');

        $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'sahan@example.com',
            'password' => self::PASSWORD,
        ])->assertOk()->assertJsonPath('data.email', 'sahan@example.com');

        $this->assertAuthenticated('web');
    }

    public function test_email_verification_endpoints_are_removed(): void
    {
        $this->getJson('/api/v1/auth/verify-email/1/hash')->assertNotFound();
        $this->postJson('/api/v1/auth/verify-email/resend', ['email' => 'customer@example.com'])->assertNotFound();
        $this->getJson('/api/v1/auth/mobile/verify-email/1/hash')->assertNotFound();
        $this->postJson('/api/v1/auth/mobile/verify-email/resend', ['email' => 'customer@example.com'])->assertNotFound();
    }

    public function test_password_reset_link_request_sends_email(): void
    {
        User::query()->create([
            'name' => 'Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $response = $this->postJson('/api/v1/auth/password/reset-request', [
            'email' => 'customer@example.com',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'If the email address exists, a password reset link has been sent.')
            ->assertJsonPath('meta.api_version', 'v1');
    }

    public function test_password_reset_link_request_for_unknown_email_does_not_reveal_existence(): void
    {
        $response = $this->postJson('/api/v1/auth/password/reset-request', [
            'email' => 'unknown@example.com',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'If the email address exists, a password reset link has been sent.');
    }

    public function test_password_reset_works_with_valid_token(): void
    {
        $user = User::query()->create([
            'name' => 'Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $token = Password::broker()->createToken($user);

        $response = $this->postJson('/api/v1/auth/password/reset', [
            'email' => 'customer@example.com',
            'token' => $token,
            'password' => 'NewPassword123',
            'password_confirmation' => 'NewPassword123',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'Password reset successfully.')
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertTrue(Hash::check('NewPassword123', User::query()->where('id', $user->id)->value('password')));
        $this->assertFalse(Hash::check(self::PASSWORD, User::query()->where('id', $user->id)->value('password')));
    }

    public function test_password_reset_rejects_invalid_token(): void
    {
        $response = $this->postJson('/api/v1/auth/password/reset', [
            'email' => 'customer@example.com',
            'token' => 'invalid-token',
            'password' => 'NewPassword123',
            'password_confirmation' => 'NewPassword123',
        ]);

        $response
            ->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated');
    }

    public function test_password_reset_rejects_expired_token(): void
    {
        $user = User::query()->create([
            'name' => 'Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $token = Password::broker()->createToken($user);

        // Expire the token by setting created_at to 2 hours ago (Laravel default expiry is 60 minutes)
        DB::table('password_reset_tokens')
            ->where('email', 'customer@example.com')
            ->update(['created_at' => now()->subHours(2)]);

        $response = $this->postJson('/api/v1/auth/password/reset', [
            'email' => 'customer@example.com',
            'token' => $token,
            'password' => 'NewPassword123',
            'password_confirmation' => 'NewPassword123',
        ]);

        $response
            ->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated');
    }

    public function test_password_reset_validates_password_strength(): void
    {
        $user = User::query()->create([
            'name' => 'Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $token = Password::broker()->createToken($user);

        $response = $this->postJson('/api/v1/auth/password/reset', [
            'email' => 'customer@example.com',
            'token' => $token,
            'password' => 'short',
            'password_confirmation' => 'short',
        ]);

        $response
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['password']]]);
    }

    public function test_password_reset_rejects_mismatched_password_confirmation(): void
    {
        $user = User::query()->create([
            'name' => 'Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $token = Password::broker()->createToken($user);

        $response = $this->postJson('/api/v1/auth/password/reset', [
            'email' => 'customer@example.com',
            'token' => $token,
            'password' => 'NewPassword123',
            'password_confirmation' => 'DifferentPassword456',
        ]);

        $response
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['password']]]);
    }

    public function test_login_accepts_unverified_user(): void
    {
        User::query()->create([
            'name' => 'Unverified Customer',
            'email' => 'unverified@example.com',
            'password' => self::PASSWORD,
            'role' => User::ROLE_CUSTOMER,
        ]);

        $response = $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'unverified@example.com',
            'password' => self::PASSWORD,
        ]);

        $response->assertOk()->assertJsonPath('data.email', 'unverified@example.com');

        $this->assertAuthenticated('web');
    }

    public function test_unverified_user_can_access_protected_endpoints_after_login(): void
    {
        User::query()->create([
            'name' => 'Unverified Customer',
            'email' => 'unverified@example.com',
            'password' => self::PASSWORD,
            'role' => User::ROLE_CUSTOMER,
        ]);

        $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'unverified@example.com',
            'password' => self::PASSWORD,
        ])->assertOk();

        $this->stateful()->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'unverified@example.com')
            ->assertJsonPath('data.email_verified_at', null);
    }

    public function test_password_reset_request_rate_limited(): void
    {
        RateLimiter::clear('password.reset.request');

        User::query()->create([
            'name' => 'Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        // Make 4 requests (limit is 3 per minute)
        for ($i = 0; $i < 4; $i++) {
            $response = $this->postJson('/api/v1/auth/password/reset-request', [
                'email' => 'customer@example.com',
            ]);
        }

        $response->assertTooManyRequests();
    }

    private function stateful(): static
    {
        return $this->withHeader('Origin', 'http://localhost:5173');
    }
}
