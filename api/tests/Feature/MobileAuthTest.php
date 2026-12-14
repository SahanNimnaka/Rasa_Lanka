<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MobileAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_mobile_login_returns_an_access_token(): void
    {
        $user = User::factory()->create([
            'email' => 'mobile-login@example.com',
            'password' => 'Password123',
        ]);

        $response = $this->postJson('/api/v1/auth/mobile/login', [
            'email' => 'mobile-login@example.com',
            'password' => 'Password123',
        ]);

        $response
            ->assertOk()
            ->assertJsonStructure(['data' => ['access_token', 'token_type', 'expires_in', 'user']])
            ->assertJsonPath('data.token_type', 'Bearer');

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $user->id,
        ]);
    }

    public function test_mobile_login_rejects_wrong_password(): void
    {
        User::factory()->create([
            'email' => 'mobile-login@example.com',
            'password' => 'Password123',
        ]);

        $response = $this->postJson('/api/v1/auth/mobile/login', [
            'email' => 'mobile-login@example.com',
            'password' => 'WrongPassword1',
        ]);

        $response->assertUnauthorized();
    }

    public function test_mobile_register_creates_a_customer(): void
    {
        $response = $this->postJson('/api/v1/auth/mobile/register', [
            'name' => 'Mobile Customer',
            'email' => 'mobile-register@example.com',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.email', 'mobile-register@example.com');

        $this->assertDatabaseHas('users', ['email' => 'mobile-register@example.com']);
    }
}
