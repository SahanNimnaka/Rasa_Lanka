<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class CustomerAccountLifecycleTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'Password123';

    public function test_registration_creates_unverified_user_without_auth_session(): void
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
    }

    public function test_email_verification_verifies_unverified_user(): void
    {
        $user = User::query()->create([
            'name' => 'Unverified User',
            'email' => 'unverified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $hash = sha1($user->getEmailForVerification());

        $response = $this->getJson('/api/v1/auth/verify-email/'.$user->id.'/'.$hash);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'Email verified successfully.')
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertNotNull(User::query()->where('id', $user->id)->value('email_verified_at'));
    }

    public function test_email_verification_rejects_invalid_hash(): void
    {
        $user = User::query()->create([
            'name' => 'Unverified User',
            'email' => 'unverified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $response = $this->getJson('/api/v1/auth/verify-email/'.$user->id.'/invalid-hash');

        $response
            ->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated');

        $this->assertNull(User::query()->where('id', $user->id)->value('email_verified_at'));
    }

    public function test_email_verification_returns_already_verified_for_verified_user(): void
    {
        $user = User::query()->create([
            'name' => 'Verified User',
            'email' => 'verified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
            'email_verified_at' => now(),
        ]);

        $hash = sha1($user->getEmailForVerification());

        $response = $this->getJson('/api/v1/auth/verify-email/'.$user->id.'/'.$hash);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'Email already verified.');
    }

    public function test_email_verification_rejects_unknown_user(): void
    {
        $response = $this->getJson('/api/v1/auth/verify-email/999999/'.sha1('unknown@example.com'));

        $response->assertNotFound();
    }

    public function test_resend_verification_email_sends_for_unverified_user(): void
    {
        User::query()->create([
            'name' => 'Unverified User',
            'email' => 'unverified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $response = $this->stateful()->postJson('/api/v1/auth/verify-email/resend', [
            'email' => 'unverified@example.com',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'Verification email sent.')
            ->assertJsonPath('meta.api_version', 'v1');
    }

    public function test_resend_verification_email_returns_already_verified_for_verified_user(): void
    {
        User::query()->create([
            'name' => 'Verified User',
            'email' => 'verified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
            'email_verified_at' => now(),
        ]);

        $response = $this->stateful()->postJson('/api/v1/auth/verify-email/resend', [
            'email' => 'verified@example.com',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'Email already verified.');
    }

    public function test_resend_verification_email_for_unknown_email_does_not_reveal_existence(): void
    {
        $response = $this->stateful()->postJson('/api/v1/auth/verify-email/resend', [
            'email' => 'unknown@example.com',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'If the email address exists, a verification email has been sent.');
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
            ->assertJsonPath('data.message', 'Password reset link sent.')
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

    private function stateful(): static
    {
        return $this->withHeader('Origin', 'http://localhost:5173');
    }
}
