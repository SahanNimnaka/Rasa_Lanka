<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Testing\TestResponse;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\AbstractTransport;
use Tests\TestCase;

/**
 * When email delivery fails, auth endpoints answer exactly as they do when it
 * works: no 500 that only known addresses trigger (account enumeration), and
 * no failed response for data that was already saved.
 */
class AuthMailFailureTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'Password123';

    protected function setUp(): void
    {
        parent::setUp();

        Mail::extend('failing', fn () => new class extends AbstractTransport
        {
            protected function doSend(SentMessage $message): void
            {
                throw new TransportException('Connection to smtp-relay.example refused for user secret-login');
            }

            public function __toString(): string
            {
                return 'failing://';
            }
        });
        config([
            'mail.mailers.failing' => ['transport' => 'failing'],
            'mail.default' => 'failing',
            'app.frontend_url' => 'https://customer.rasalanka.test',
        ]);
        Exceptions::fake();
    }

    private function stateful(): static
    {
        return $this->withHeader('Origin', 'http://localhost:5173');
    }

    private function customer(string $email): User
    {
        return User::query()->create([
            'name' => 'Customer',
            'email' => $email,
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);
    }

    /** The response without the per-request id. */
    private function body(TestResponse $response): array
    {
        $json = $response->json();
        unset($json['request_id']);

        return $json;
    }

    private function assertLeaksNothing(TestResponse $response): void
    {
        $this->assertStringNotContainsString('smtp-relay', (string) $response->getContent());
        $this->assertStringNotContainsString('secret-login', (string) $response->getContent());
    }

    public function test_password_reset_answers_the_same_for_known_and_unknown_addresses_when_mail_fails(): void
    {
        $this->customer('known@example.com');

        $known = $this->stateful()->postJson('/api/v1/auth/password/reset-request', ['email' => 'known@example.com'])->assertOk();
        $unknown = $this->stateful()->postJson('/api/v1/auth/password/reset-request', ['email' => 'unknown@example.com'])->assertOk();

        $this->assertSame($this->body($unknown), $this->body($known));
        $this->assertLeaksNothing($known);
        Exceptions::assertReported(TransportException::class);
    }

    public function test_registration_needs_no_email_delivery_or_frontend_configuration(): void
    {
        config(['app.frontend_url' => null]);
        Mail::fake();
        Notification::fake();

        $response = $this->stateful()->postJson('/api/v1/auth/register', [
            'name' => 'New Customer',
            'email' => 'new@example.com',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
        ])->assertCreated();

        $this->assertLeaksNothing($response);
        $this->assertNull(User::query()->where('email', 'new@example.com')->sole()->email_verified_at);
        Mail::assertNothingOutgoing();
        Notification::assertNothingSent();
    }
}
