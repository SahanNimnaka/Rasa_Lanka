<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Transport\Smtp\EsmtpTransport;
use Symfony\Component\Mailer\Transport\Smtp\Stream\SocketStream;
use Tests\TestCase;

/**
 * Brevo's SMTP relay is reached on port 2525 with STARTTLS required. SnapDeploy
 * allows outbound SMTP ports, but 2525 keeps the one configuration that was
 * verified for the previous host. No connection is made.
 */
class BrevoMailConfigTest extends TestCase
{
    private function brevoTransport(): EsmtpTransport
    {
        $transport = Mail::mailer('brevo')->getSymfonyTransport();
        $this->assertInstanceOf(EsmtpTransport::class, $transport);

        return $transport;
    }

    public function test_brevo_on_port_2525_requires_starttls(): void
    {
        // The production values from deploy/snapdeploy.env.example (a local .env may differ).
        config(['mail.mailers.brevo.host' => 'smtp-relay.brevo.com', 'mail.mailers.brevo.port' => 2525]);
        // STARTTLS is required unless MAIL_REQUIRE_TLS explicitly turns it off.
        $this->assertTrue(config('mail.mailers.brevo.require_tls'));

        $transport = $this->brevoTransport();
        $stream = $transport->getStream();

        $this->assertInstanceOf(SocketStream::class, $stream);
        $this->assertSame('smtp-relay.brevo.com', $stream->getHost());
        $this->assertSame(2525, $stream->getPort());
        // Plain SMTP upgraded with STARTTLS, never sent unencrypted.
        $this->assertFalse($stream->isTLS());
        $this->assertTrue($transport->isAutoTls());
        $this->assertTrue($transport->isTlsRequired());
        $this->assertSame(10.0, $stream->getTimeout());
    }

    public function test_snapdeploy_manifest_uses_brevo_on_port_2525_with_tls_required(): void
    {
        $manifest = (string) file_get_contents(base_path('../deploy/snapdeploy.env.example'));

        foreach ([
            'MAIL_MAILER' => 'brevo',
            'MAIL_HOST' => 'smtp-relay.brevo.com',
            'MAIL_PORT' => '2525',
            'MAIL_REQUIRE_TLS' => 'true',
        ] as $key => $value) {
            $this->assertMatchesRegularExpression('/^'.$key.'='.preg_quote($value, '/').'$/m', $manifest, $key);
        }
        // Credentials are entered in SnapDeploy, never committed.
        $this->assertMatchesRegularExpression('/^MAIL_PASSWORD=<[^>]+>$/m', $manifest);
        $this->assertStringNotContainsString('MAIL_PORT=587', $manifest);
    }

    public function test_port_465_switches_to_implicit_tls(): void
    {
        config(['mail.mailers.brevo.port' => 465]);

        $this->assertTrue($this->brevoTransport()->getStream()->isTLS());
    }

    public function test_credentials_come_only_from_configuration(): void
    {
        config(['mail.mailers.brevo.username' => 'smtp-login@example.test', 'mail.mailers.brevo.password' => 'not-a-real-key']);

        $transport = $this->brevoTransport();

        $this->assertSame('smtp-login@example.test', $transport->getUsername());
        $this->assertSame('not-a-real-key', $transport->getPassword());
    }
}
