<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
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

        $url = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())],
            false,
        );

        $response = $this->getJson($url);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'Email verified successfully.')
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertNotNull(User::query()->where('id', $user->id)->value('email_verified_at'));
    }

    public function test_email_verification_rejects_invalid_signature(): void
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

    public function test_email_verification_rejects_expired_link(): void
    {
        $user = User::query()->create([
            'name' => 'Unverified User',
            'email' => 'unverified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $url = URL::temporarySignedRoute(
            'verification.verify',
            now()->subMinutes(1),
            ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())],
            false,
        );

        $response = $this->getJson($url);

        $response
            ->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated');

        $this->assertNull(User::query()->where('id', $user->id)->value('email_verified_at'));
    }

    public function test_email_verification_rejects_modified_user_id(): void
    {
        $userA = User::query()->create([
            'name' => 'User A',
            'email' => 'user-a@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $userB = User::query()->create([
            'name' => 'User B',
            'email' => 'user-b@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        // Generate a signed URL for user A, but attempt to verify user B's ID
        $url = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $userA->id, 'hash' => sha1($userA->getEmailForVerification())],
            false,
        );

        // Replace user A's ID in the URL with user B's ID (signature will be invalid)
        $tamperedUrl = str_replace('/'.$userA->id.'/', '/'.$userB->id.'/', $url);

        $response = $this->getJson($tamperedUrl);

        $response
            ->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated');

        $this->assertNull(User::query()->where('id', $userB->id)->value('email_verified_at'));
    }

    public function test_email_verification_cross_user_attempt_blocked(): void
    {
        $userA = User::query()->create([
            'name' => 'User A',
            'email' => 'user-a@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $userB = User::query()->create([
            'name' => 'User B',
            'email' => 'user-b@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        // Generate signed URL for user A
        $url = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $userA->id, 'hash' => sha1($userA->getEmailForVerification())],
            false,
        );

        // Attempt to verify user B using user A's signed URL
        $response = $this->getJson(str_replace(
            '/'.$userA->id.'/',
            '/'.$userB->id.'/',
            $url
        ));

        $response->assertUnauthorized();
        $this->assertNull(User::query()->where('id', $userB->id)->value('email_verified_at'));
        $this->assertNull(User::query()->where('id', $userA->id)->value('email_verified_at'));
    }

    public function test_email_verification_returns_already_verified_for_verified_user(): void
    {
        $user = User::query()->create([
            'name' => 'Verified User',
            'email' => 'verified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);
        $user->email_verified_at = now();
        $user->save();

        $url = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())],
            false,
        );

        $response = $this->getJson($url);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'Email already verified.');
    }

    public function test_email_verification_rejects_unknown_user_like_an_invalid_link(): void
    {
        $url = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => 999999, 'hash' => sha1('unknown@example.com')],
            false,
        );

        $response = $this->getJson($url);

        $response
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');
    }

    public function test_resend_verification_email_sends_for_unverified_user(): void
    {
        $user = User::query()->create([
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
            ->assertJsonPath('data.message', 'If the email address exists, a verification email has been sent.')
            ->assertJsonPath('meta.api_version', 'v1');
    }

    public function test_resend_verification_email_does_not_reveal_a_verified_account(): void
    {
        $user = User::query()->create([
            'name' => 'Verified User',
            'email' => 'verified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);
        $user->email_verified_at = now();
        $user->save();

        $response = $this->stateful()->postJson('/api/v1/auth/verify-email/resend', [
            'email' => 'verified@example.com',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.message', 'If the email address exists, a verification email has been sent.');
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

    public function test_login_rejects_unverified_user(): void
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

        $response
            ->assertForbidden()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated')
            ->assertJsonPath('error.message', 'Email address not verified. Please verify your email before logging in.');

        $this->assertGuest('web');
    }

    public function test_protected_endpoint_rejects_unverified_user(): void
    {
        $user = User::query()->create([
            'name' => 'Unverified Customer',
            'email' => 'unverified@example.com',
            'password' => self::PASSWORD,
            'role' => User::ROLE_CUSTOMER,
        ]);

        // Unverified user cannot access /me even with session (no session created since login is blocked)
        $this->getJson('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');
    }

    public function test_resend_verification_email_rate_limited(): void
    {
        RateLimiter::clear('verification.resend');

        User::query()->create([
            'name' => 'Unverified User',
            'email' => 'unverified@example.com',
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        // Make 4 requests (limit is 3 per minute)
        for ($i = 0; $i < 4; $i++) {
            $response = $this->stateful()->postJson('/api/v1/auth/verify-email/resend', [
                'email' => 'unverified@example.com',
            ]);
        }

        $response->assertTooManyRequests();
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
