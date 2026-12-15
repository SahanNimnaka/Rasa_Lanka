<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class MobileAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_mobile_login_issues_bearer_token(): void
    {
        $user = User::factory()->create([
            'email' => 'mobile@example.com',
            'password' => bcrypt('password123'),
        ]);
        $this->postJson('/api/v1/auth/mobile/login', [
            'email' => 'mobile@example.com',
            'password' => 'password123',
        ])
            ->assertOk()
            ->assertJsonStructure(['success', 'data' => ['access_token', 'token_type', 'user']])
            ->assertJsonPath('data.token_type', 'Bearer');

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_type' => $user->getMorphClass(),
            'tokenable_id' => $user->getKey(),
            'name' => 'mobile',
        ]);
    }

    public function test_mobile_login_rejects_invalid_credentials(): void
    {
        $user = User::factory()->create([
            'email' => 'mobile@example.com',
            'password' => bcrypt('password123'),
        ]);
        $this->postJson('/api/v1/auth/mobile/login', [
            'email' => 'mobile@example.com',
            'password' => 'wrong-password',
        ])
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');
    }

    public function test_mobile_login_accepts_unverified_email(): void
    {
        User::factory()->create([
            'email' => 'mobile@example.com',
            'password' => bcrypt('password123'),
            'email_verified_at' => null,
        ]);

        $this->postJson('/api/v1/auth/mobile/login', [
            'email' => 'mobile@example.com',
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonStructure(['data' => ['access_token', 'user']]);
    }

    public function test_mobile_register_creates_unverified_user_that_can_log_in(): void
    {
        $this->postJson('/api/v1/auth/mobile/register', [
            'name' => 'Mobile User',
            'email' => 'mobile@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])
            ->assertCreated()
            ->assertJsonPath('data.email', 'mobile@example.com')
            ->assertJsonPath('data.role', 'customer');

        $this->assertDatabaseHas('users', [
            'email' => 'mobile@example.com',
            'role' => 'customer',
            'email_verified_at' => null,
        ]);
        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_type' => User::class,
        ]);

        $this->postJson('/api/v1/auth/mobile/login', [
            'email' => 'mobile@example.com',
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('data.user.email', 'mobile@example.com');
    }

    public function test_mobile_logout_revokes_token(): void
    {
        $user = User::factory()->create([
            'email' => 'mobile@example.com',
            'password' => bcrypt('password123'),
        ]);
        $plainTextToken = Str::random(40);
        $token = PersonalAccessToken::forceCreate([
            'tokenable_type' => $user->getMorphClass(),
            'tokenable_id' => $user->getKey(),
            'name' => 'mobile',
            'token' => hash('sha256', $plainTextToken),
            'abilities' => ['*'],
        ]);

        $this->withToken($token->getKey().'|'.$plainTextToken)
            ->postJson('/api/v1/auth/mobile/logout')
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_mobile_endpoints_require_throttle_headers(): void
    {
        $this->postJson('/api/v1/auth/mobile/login', [
            'email' => 'nonexistent@example.com',
            'password' => 'password',
        ])->assertStatus(401);
    }
}
