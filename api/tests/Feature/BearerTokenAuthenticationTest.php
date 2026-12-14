<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BearerTokenAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_bearer_tokens_can_authenticate_protected_customer_endpoints(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('bearer-test')->plainTextToken;

        foreach ([
            '/api/v1/user',
            '/api/v1/me',
            '/api/v1/auth/me',
        ] as $uri) {
            $this->withToken($token)
                ->getJson($uri)
                ->assertOk()
                ->assertJsonPath('success', true)
                ->assertJsonPath('data.id', $user->id);
        }
    }

    public function test_bearer_token_logout_revokes_the_token(): void
    {
        $user = User::factory()->create();
        $tokenModel = $user->createToken('bearer-test');
        $plainTextToken = $tokenModel->plainTextToken;

        $this->withToken($plainTextToken)
            ->postJson('/api/v1/auth/mobile/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_bearer_token_session_logout_revokes_token(): void
    {
        $user = User::factory()->create();
        $tokenModel = $user->createToken('bearer-test');
        $plainTextToken = $tokenModel->plainTextToken;

        $this->withToken($plainTextToken)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_bearer_token_without_user_rejected(): void
    {
        $this->postJson('/api/v1/auth/logout')
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');
    }
}
