<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class BearerTokenAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_bearer_tokens_cannot_authenticate_protected_customer_endpoints(): void
    {
        $user = User::factory()->create();
        $token = $this->createBearerToken($user);

        foreach ([
            '/api/v1/user',
            '/api/v1/me',
            '/api/v1/auth/me',
        ] as $uri) {
            $this->withToken($token)
                ->getJson($uri)
                ->assertUnauthorized()
                ->assertJsonPath('success', false)
                ->assertJsonPath('error.code', 'unauthenticated');
        }
    }

    public function test_bearer_token_logout_returns_401_without_a_server_error(): void
    {
        $user = User::factory()->create();
        $token = $this->createBearerToken($user);

        $this->withToken($token)
            ->postJson('/api/v1/auth/logout')
            ->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated');

        $this->assertDatabaseCount('personal_access_tokens', 1);
        $this->assertGuest('web');
    }

    private function createBearerToken(User $user): string
    {
        $plainTextToken = Str::random(40);

        $record = PersonalAccessToken::forceCreate([
            'tokenable_type' => $user->getMorphClass(),
            'tokenable_id' => $user->getKey(),
            'name' => 'bearer-rejection-test',
            'token' => hash('sha256', $plainTextToken),
            'abilities' => ['*'],
        ]);

        return $record->getKey().'|'.$plainTextToken;
    }
}
