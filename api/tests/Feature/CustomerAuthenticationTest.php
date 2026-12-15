<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CustomerAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'Password123';

    public function test_customer_can_register_without_verification_and_log_in(): void
    {
        $response = $this->stateful()->postJson('/api/v1/register', [
            'name' => '  Sahan Perera  ',
            'email' => '  SAHAN@Example.com ',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Sahan Perera')
            ->assertJsonPath('data.email', 'sahan@example.com')
            ->assertJsonPath('data.role', User::ROLE_CUSTOMER)
            ->assertJsonPath('data.email_verified_at', null)
            ->assertJsonPath('meta.api_version', 'v1')
            ->assertJsonMissingPath('data.password')
            ->assertJsonMissingPath('data.remember_token');

        $user = User::query()->where('email', 'sahan@example.com')->firstOrFail();

        $this->assertSame(User::ROLE_CUSTOMER, $user->role);
        $this->assertTrue(Hash::check(self::PASSWORD, $user->password));
        $this->assertNull($user->email_verified_at);
        $this->assertGuest('web');

        $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'sahan@example.com',
            'password' => self::PASSWORD,
        ])->assertOk()->assertJsonPath('data.email', 'sahan@example.com');

        $this->assertAuthenticated('web');
    }

    public function test_registration_does_not_authenticate_user(): void
    {
        $this->stateful()->postJson('/api/v1/auth/register', [
            'name' => 'No Session Customer',
            'email' => 'no-session@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
        ])->assertCreated();

        $this->assertGuest('web');
    }

    public function test_registration_ignores_client_supplied_role_and_privilege_fields(): void
    {
        $response = $this->stateful()->postJson('/api/v1/auth/register', [
            'name' => 'Customer Account',
            'email' => 'customer@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
            'role' => 'admin',
            'is_admin' => true,
            'email_verified_at' => now()->toISOString(),
        ]);

        $response->assertCreated()->assertJsonPath('data.role', User::ROLE_CUSTOMER);

        $this->assertDatabaseHas('users', [
            'email' => 'customer@example.com',
            'role' => User::ROLE_CUSTOMER,
            'email_verified_at' => null,
        ]);
    }

    public function test_registration_rejects_requests_without_a_stateful_browser_origin(): void
    {
        $response = $this->postJson('/api/v1/register', [
            'name' => 'No Origin Customer',
            'email' => 'no-origin@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
        ]);

        $response
            ->assertBadRequest()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'bad_request')
            ->assertJsonPath(
                'error.message',
                'A stateful browser session is required for this endpoint.',
            )
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertDatabaseCount('users', 0);
        $this->assertGuest('web');
    }

    public function test_login_rejects_requests_without_a_stateful_browser_origin(): void
    {
        User::factory()->create([
            'email' => 'no-origin-login@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'no-origin-login@example.com',
            'password' => self::PASSWORD,
        ]);

        $response
            ->assertBadRequest()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'bad_request')
            ->assertJsonPath(
                'error.message',
                'A stateful browser session is required for this endpoint.',
            )
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertGuest('web');
    }

    public function test_registration_rejects_duplicate_email_with_validation_envelope(): void
    {
        User::factory()->create(['email' => 'existing@example.com']);

        $response = $this->stateful()->postJson('/api/v1/auth/register', [
            'name' => 'Existing Customer',
            'email' => 'existing@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
        ]);

        $response
            ->assertUnprocessable()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonPath('meta.api_version', 'v1')
            ->assertJsonStructure(['error' => ['code', 'message', 'details' => ['email']]]);

        $this->assertIsString($response->json('request_id'));
        $this->assertSame(1, User::query()->where('email', 'existing@example.com')->count());
    }

    public function test_registration_rejects_weak_or_unconfirmed_passwords(): void
    {
        $weak = $this->stateful()->postJson('/api/v1/auth/register', [
            'name' => 'Weak Password',
            'email' => 'weak@example.com',
            'password' => 'short',
            'password_confirmation' => 'short',
        ]);

        $weak
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['password']]]);

        $mismatch = $this->stateful()->postJson('/api/v1/auth/register', [
            'name' => 'Mismatch Password',
            'email' => 'mismatch@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => 'Password456',
        ]);

        $mismatch
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['password']]]);

        $this->assertDatabaseCount('users', 0);
    }

    public function test_customer_can_login_with_valid_credentials(): void
    {
        $user = User::factory()->create([
            'email' => 'sahan@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->stateful()->postJson('/api/v1/login', [
            'email' => 'SAHAN@example.com',
            'password' => self::PASSWORD,
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.email', 'sahan@example.com')
            ->assertJsonPath('data.role', User::ROLE_CUSTOMER)
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertAuthenticated('web');
    }

    public function test_login_regenerates_the_pre_authentication_session_id(): void
    {
        User::factory()->create([
            'email' => 'rotation@example.com',
            'password' => self::PASSWORD,
        ]);
        $this->withSession(['pre_auth_marker' => true]);
        $preAuthenticationSessionId = app('session')->driver()->getId();

        $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'rotation@example.com',
            'password' => self::PASSWORD,
        ])->assertOk();

        $this->assertNotSame(
            $preAuthenticationSessionId,
            app('session')->driver()->getId(),
        );
    }

    public function test_login_rejects_invalid_credentials_with_401_envelope(): void
    {
        User::factory()->create([
            'email' => 'sahan@example.com',
            'password' => self::PASSWORD,
        ]);

        $response = $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'sahan@example.com',
            'password' => 'WrongPassword1',
        ]);

        $response
            ->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated')
            ->assertJsonPath('error.message', 'The provided credentials are incorrect.')
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertGuest('web');
    }

    public function test_login_requires_valid_email_and_password_fields(): void
    {
        $response = $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'not-an-email',
        ]);

        $response
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['details' => ['email', 'password']]]);
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');
    }

    public function test_me_returns_the_authenticated_customer_profile(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->withSession(['auth_started_at' => now()->timestamp])
            ->stateful()
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.email', $user->email)
            ->assertJsonPath('data.role', User::ROLE_CUSTOMER);
    }

    public function test_login_session_cookie_authenticates_the_next_request(): void
    {
        $user = User::factory()->create([
            'email' => 'session@example.com',
            'password' => self::PASSWORD,
        ]);

        $login = $this->stateful()->postJson('/api/v1/auth/login', [
            'email' => 'session@example.com',
            'password' => self::PASSWORD,
        ]);

        $login->assertOk();

        $cookieName = (string) config('session.cookie');
        $sessionCookie = collect($login->headers->getCookies())
            ->first(fn ($cookie): bool => $cookie->getName() === $cookieName);

        $this->assertNotNull($sessionCookie, 'Expected a session cookie after login.');
        $this->assertTrue($sessionCookie->isHttpOnly());
        $this->assertSame('lax', $sessionCookie->getSameSite());
        $this->assertFalse($sessionCookie->isSecure());

        $this->stateful()
            ->withCookie($cookieName, $sessionCookie->getValue())
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.id', $user->id);
    }

    public function test_logout_invalidates_the_session_and_rotates_the_csrf_token(): void
    {
        $user = User::factory()->create();
        $this->withSession(['_token' => 'pre-logout-csrf-token']);
        $preLogoutToken = app('session')->driver()->token();

        $this->actingAs($user)
            ->stateful()
            ->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('data', null);

        $this->assertNotSame($preLogoutToken, app('session')->driver()->token());
        $this->assertGuest('web');
    }

    public function test_customer_session_expires_after_the_approved_absolute_lifetime(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->withSession(['auth_started_at' => now()->subHours(8)->timestamp])
            ->stateful()
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');

        $this->assertGuest('web');
    }

    public function test_customer_idle_session_lifetime_matches_the_approved_policy(): void
    {
        $this->assertSame(30, config('session.lifetime'));
    }

    public function test_customer_session_without_authentication_time_is_rejected(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->stateful()
            ->withSession(['auth_started_at' => now()->subHours(9)->timestamp])
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');

        $this->assertGuest('web');
    }

    public function test_customer_can_logout_and_session_is_invalidated(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->stateful()
            ->postJson('/api/v1/logout');

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data', null)
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertGuest('web');
    }

    public function test_unauthenticated_logout_returns_401(): void
    {
        $this->stateful()
            ->postJson('/api/v1/auth/logout')
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');
    }

    private function stateful(): static
    {
        return $this->withHeader('Origin', 'http://localhost:5173');
    }
}
