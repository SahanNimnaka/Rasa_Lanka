<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CreateAdminUserCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_an_admin_who_can_start_admin_login(): void
    {
        $this->artisan('admin:create', ['email' => 'Owner@Example.test'])
            ->expectsQuestion('Password (at least 12 characters)', 'correct-horse-battery')
            ->expectsQuestion('Repeat password', 'correct-horse-battery')
            ->assertSuccessful();

        $user = User::query()->where('email', 'owner@example.test')->firstOrFail();
        $this->assertSame('super_admin', $user->role);
        $this->assertTrue(Hash::check('correct-horse-battery', $user->password));

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'owner@example.test',
            'password' => 'correct-horse-battery',
        ])->assertOk()->assertJsonPath('data.mfa_required', true);
    }

    public function test_it_rejects_short_passwords_and_unknown_roles(): void
    {
        $this->artisan('admin:create', ['email' => 'a@example.test'])
            ->expectsQuestion('Password (at least 12 characters)', 'short')
            ->assertFailed();

        $this->artisan('admin:create', ['email' => 'a@example.test', '--role' => 'customer'])
            ->assertFailed();

        $this->assertDatabaseMissing('users', ['email' => 'a@example.test']);
    }
}
