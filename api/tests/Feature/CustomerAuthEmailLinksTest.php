<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\FrontendUrl;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use RuntimeException;
use Symfony\Component\Mime\Email;
use Tests\TestCase;

/**
 * Links in customer emails must open the customer frontend (configured by FRONTEND_URL),
 * while the API keeps validating reset tokens and signed verification parameters.
 */
class CustomerAuthEmailLinksTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'Password123';

    private const NEW_PASSWORD = 'NewPassword456';

    private const FRONTEND = 'https://customer.rasalanka.test';

    // ---------------------------------------------------------------- helpers

    private function stateful(): static
    {
        return $this->withHeader('Origin', 'http://localhost:5173');
    }

    private function customer(string $email = 'customer@example.com', bool $verified = true): User
    {
        $user = User::query()->create([
            'name' => 'Customer',
            'email' => $email,
            'password' => Hash::make(self::PASSWORD),
            'role' => User::ROLE_CUSTOMER,
        ]);

        if ($verified) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        return $user->refresh();
    }

    /** Requests a reset link and returns the URL from the reset notification's button. */
    private function requestResetLink(User $user): string
    {
        Notification::fake();

        $this->postJson('/api/v1/auth/password/reset-request', ['email' => $user->email])->assertOk();

        $url = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user, &$url) {
            $url = $notification->toMail($user)->actionUrl;

            return true;
        });

        return $url;
    }

    /** @return array{token: string, email: string} */
    private function resetQuery(string $url): array
    {
        parse_str((string) parse_url($url, PHP_URL_QUERY), $query);

        return ['token' => (string) $query['token'], 'email' => (string) $query['email']];
    }

    /** @return list<string> Bodies of every email the array mailer has captured. */
    private function sentEmailBodies(): array
    {
        return collect(app('mailer')->getSymfonyTransport()->messages())
            ->map(fn ($sent) => $sent->getOriginalMessage())
            ->filter(fn ($message) => $message instanceof Email)
            ->map(fn (Email $message) => (string) $message->getTextBody())
            ->values()
            ->all();
    }

    private function verificationLinkFromLastEmail(): string
    {
        $bodies = $this->sentEmailBodies();
        $this->assertNotEmpty($bodies, 'No verification email was sent.');
        $this->assertSame(1, preg_match('#https?://\S+#', end($bodies), $match));

        return $match[0];
    }

    /** Turns a frontend verification link into the API request the customer app makes. */
    private function apiVerificationPath(string $frontendLink): string
    {
        $parts = parse_url($frontendLink);
        $path = substr($parts['path'], strlen(FrontendUrl::VERIFY_EMAIL_PATH));

        return '/api/v1/auth/verify-email'.$path.'?'.$parts['query'];
    }

    private function registerCustomer(string $email = 'new.customer@example.com'): User
    {
        $this->stateful()->postJson('/api/v1/auth/register', [
            'name' => 'New Customer',
            'email' => $email,
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
        ])->assertCreated();

        return User::query()->where('email', $email)->firstOrFail();
    }

    // ------------------------------------------------------- password reset

    public function test_reset_email_links_to_the_customer_frontend_reset_screen(): void
    {
        $user = $this->customer();

        $url = $this->requestResetLink($user);

        $this->assertStringStartsWith(self::FRONTEND.'/reset-password?', $url);
        $query = $this->resetQuery($url);
        $this->assertSame($user->email, $query['email']);
        $this->assertNotSame('', $query['token']);
        $this->assertStringNotContainsString('/api/', $url);
        $this->assertStringNotContainsString((string) config('app.url'), $url);
    }

    public function test_reset_link_origin_comes_from_configuration(): void
    {
        config(['app.frontend_url' => 'https://app.example.org/']);
        $user = $this->customer();

        $url = $this->requestResetLink($user);

        $this->assertStringStartsWith('https://app.example.org/reset-password?token=', $url);
    }

    public function test_reset_link_encodes_the_email_address(): void
    {
        $user = $this->customer('first+tag@example.com');

        $url = $this->requestResetLink($user);

        $this->assertStringContainsString('email=first%2Btag%40example.com', $url);
        $this->assertSame('first+tag@example.com', $this->resetQuery($url)['email']);
    }

    public function test_frontend_url_must_be_configured(): void
    {
        config(['app.frontend_url' => null]);

        $this->expectException(RuntimeException::class);
        FrontendUrl::resetPassword('token', 'customer@example.com');
    }

    public function test_token_from_the_emailed_link_resets_the_password_and_ends_sessions(): void
    {
        $user = $this->customer();
        DB::table('sessions')->insert([
            'id' => 'existing-session',
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'test',
            'payload' => '',
            'last_activity' => now()->timestamp,
        ]);
        $query = $this->resetQuery($this->requestResetLink($user));

        $response = $this->postJson('/api/v1/auth/password/reset', [
            ...$query,
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ]);

        $response->assertOk()->assertJsonPath('data.message', 'Password reset successfully.');
        $this->assertStringNotContainsString($query['token'], $response->getContent());
        $this->assertTrue(Hash::check(self::NEW_PASSWORD, $user->fresh()->password));
        $this->assertDatabaseMissing('sessions', ['user_id' => $user->id]);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
    }

    public function test_a_reset_token_cannot_be_used_twice(): void
    {
        $user = $this->customer();
        $query = $this->resetQuery($this->requestResetLink($user));
        $payload = [...$query, 'password' => self::NEW_PASSWORD, 'password_confirmation' => self::NEW_PASSWORD];

        $this->postJson('/api/v1/auth/password/reset', $payload)->assertOk();
        $this->postJson('/api/v1/auth/password/reset', $payload)->assertUnauthorized();
    }

    public function test_invalid_reset_token_is_rejected_without_changing_the_password(): void
    {
        $user = $this->customer();
        $query = $this->resetQuery($this->requestResetLink($user));

        $this->postJson('/api/v1/auth/password/reset', [
            'email' => $query['email'],
            'token' => 'not-the-emailed-token',
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ])->assertUnauthorized()->assertJsonPath('error.code', 'unauthenticated');

        $this->assertTrue(Hash::check(self::PASSWORD, $user->fresh()->password));
    }

    public function test_expired_reset_token_is_rejected(): void
    {
        $user = $this->customer();
        $query = $this->resetQuery($this->requestResetLink($user));

        $this->travel((int) config('auth.passwords.users.expire') + 1)->minutes();

        $this->postJson('/api/v1/auth/password/reset', [
            ...$query,
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ])->assertUnauthorized();

        $this->assertTrue(Hash::check(self::PASSWORD, $user->fresh()->password));
    }

    public function test_invalid_new_password_is_rejected_and_the_token_stays_usable(): void
    {
        $user = $this->customer();
        $query = $this->resetQuery($this->requestResetLink($user));

        $this->postJson('/api/v1/auth/password/reset', [
            ...$query,
            'password' => 'short',
            'password_confirmation' => 'short',
        ])->assertUnprocessable()->assertJsonValidationErrors(['password'], 'error.details');

        $this->assertTrue(Hash::check(self::PASSWORD, $user->fresh()->password));

        $this->postJson('/api/v1/auth/password/reset', [
            ...$query,
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ])->assertOk();
    }

    public function test_reset_request_responses_do_not_leak_the_token_or_account_existence(): void
    {
        $user = $this->customer();
        Notification::fake();

        $known = $this->postJson('/api/v1/auth/password/reset-request', ['email' => $user->email]);
        $unknown = $this->postJson('/api/v1/auth/password/reset-request', ['email' => 'nobody@example.com']);

        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use (&$token) {
            $token = $notification->token;

            return true;
        });

        $known->assertOk();
        $unknown->assertOk();
        $this->assertSame($known->json('data'), $unknown->json('data'));
        $this->assertStringNotContainsString($token, $known->getContent());
        $this->assertStringNotContainsString('token', strtolower($known->getContent()));
        // Only a hash of the token is stored.
        $this->assertNotSame($token, DB::table('password_reset_tokens')->where('email', $user->email)->value('token'));
    }

    public function test_throttled_reset_request_still_returns_the_generic_message(): void
    {
        $user = $this->customer();
        Notification::fake();

        $first = $this->postJson('/api/v1/auth/password/reset-request', ['email' => $user->email]);
        // The broker refuses a second link inside its throttle window; the response must not say so.
        $this->assertSame(Password::RESET_THROTTLED, Password::broker()->sendResetLink(['email' => $user->email]));
        $second = $this->postJson('/api/v1/auth/password/reset-request', ['email' => $user->email]);

        $this->assertSame($first->json('data'), $second->json('data'));
    }

    // --------------------------------------------------- email verification

    public function test_registration_email_links_to_the_customer_frontend_verify_screen(): void
    {
        $user = $this->registerCustomer();

        $link = $this->verificationLinkFromLastEmail();

        $hash = sha1($user->email);
        $this->assertMatchesRegularExpression(
            '#^'.preg_quote(self::FRONTEND, '#').'/verify-email/'.$user->id.'/'.$hash.'\?expires=\d+&signature=[0-9a-f]{64}$#',
            $link,
        );
        $this->assertStringNotContainsString('/api/', $link);
    }

    public function test_emailed_verification_link_verifies_the_account_without_a_session(): void
    {
        $user = $this->registerCustomer();
        $link = $this->verificationLinkFromLastEmail();

        $this->getJson($this->apiVerificationPath($link))
            ->assertOk()
            ->assertJsonPath('data.message', 'Email verified successfully.');

        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->assertGuest('web');
    }

    public function test_verification_works_through_any_api_host(): void
    {
        $user = $this->registerCustomer();
        $link = $this->verificationLinkFromLastEmail();

        // e.g. the customer app reaching the API through a dev proxy or a different hostname.
        $this->getJson('http://api.other-host.test'.$this->apiVerificationPath($link))->assertOk();

        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_verification_link_with_a_changed_signature_is_rejected(): void
    {
        $user = $this->registerCustomer();
        $link = $this->verificationLinkFromLastEmail();
        $tampered = preg_replace('/signature=([0-9a-f])/', 'signature=0$1', $link);

        $this->getJson($this->apiVerificationPath($tampered))
            ->assertUnauthorized()
            ->assertJsonPath('error.message', 'The provided verification link is invalid or has expired.');

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_verification_link_with_a_changed_expiry_is_rejected(): void
    {
        $user = $this->registerCustomer();
        $link = $this->verificationLinkFromLastEmail();
        $extended = preg_replace('/expires=\d+/', 'expires='.(now()->addYear()->timestamp), $link);

        $this->getJson($this->apiVerificationPath($extended))->assertUnauthorized();
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_expired_verification_link_is_rejected(): void
    {
        $user = $this->registerCustomer();
        $link = $this->verificationLinkFromLastEmail();

        $this->travel(61)->minutes();

        $this->getJson($this->apiVerificationPath($link))->assertUnauthorized();
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_link_issued_before_an_email_change_is_rejected(): void
    {
        $user = $this->registerCustomer();
        $link = $this->verificationLinkFromLastEmail();
        $user->forceFill(['email' => 'changed@example.com'])->save();

        $this->getJson($this->apiVerificationPath($link))->assertUnauthorized();
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_already_verified_account_gets_the_already_verified_message(): void
    {
        $this->registerCustomer();
        $link = $this->verificationLinkFromLastEmail();
        $path = $this->apiVerificationPath($link);

        $this->getJson($path)->assertOk();
        $this->getJson($path)
            ->assertOk()
            ->assertJsonPath('data.message', 'Email already verified.');
    }

    public function test_resend_sends_a_fresh_frontend_link_that_verifies(): void
    {
        $user = $this->registerCustomer();
        $this->travel(2)->minutes();

        $this->stateful()->postJson('/api/v1/auth/verify-email/resend', ['email' => $user->email])
            ->assertOk()
            ->assertJsonPath('data.message', 'If the email address exists, a verification email has been sent.');

        $this->assertCount(2, $this->sentEmailBodies());
        $link = $this->verificationLinkFromLastEmail();
        $this->assertStringStartsWith(self::FRONTEND.'/verify-email/'.$user->id.'/', $link);

        $this->getJson($this->apiVerificationPath($link))->assertOk();
        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_resend_gives_one_answer_and_mails_only_unverified_accounts(): void
    {
        $verified = $this->customer('verified@example.com');
        $unverified = $this->customer('unverified@example.com', verified: false);

        $responses = collect([$verified->email, $unverified->email, 'nobody@example.com'])
            ->map(fn (string $email) => $this->stateful()
                ->postJson('/api/v1/auth/verify-email/resend', ['email' => $email])
                ->assertOk()
                ->json('data'));

        $this->assertCount(1, $responses->unique());
        $this->assertCount(1, $this->sentEmailBodies());
        $this->assertStringContainsString('/verify-email/'.$unverified->id.'/', $this->verificationLinkFromLastEmail());
    }
}
