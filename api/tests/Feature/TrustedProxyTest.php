<?php

namespace Tests\Feature;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * Behind Render's HTTPS load balancer (and optionally a Vercel rewrite),
 * TRUSTED_PROXIES decides whether Laravel believes X-Forwarded-* headers.
 */
class TrustedProxyTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Route::get('/__proxy-probe', fn (Request $request) => [
            'ip' => $request->ip(),
            'secure' => $request->secure(),
            'url' => url('/api/v1/media/x.png'),
        ]);
    }

    private function probe(): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.1'])
            ->withHeaders([
                'X-Forwarded-For' => '203.0.113.7, 10.0.0.2',
                'X-Forwarded-Proto' => 'https',
                'X-Forwarded-Port' => '443',
            ])
            ->getJson('/__proxy-probe');
    }

    public function test_forwarded_headers_are_ignored_when_no_proxy_is_trusted(): void
    {
        config(['trustedproxy.proxies' => null]);

        $this->probe()->assertOk()->assertJson(['ip' => '10.0.0.1', 'secure' => false]);
    }

    public function test_trusting_the_calling_proxy_gives_https_and_the_last_hop(): void
    {
        config(['trustedproxy.proxies' => '*']);

        $response = $this->probe()->assertOk()->assertJson(['ip' => '10.0.0.2', 'secure' => true]);
        $this->assertStringStartsWith('https://', $response->json('url'));
    }

    public function test_trusting_the_whole_chain_gives_the_visitor_ip(): void
    {
        config(['trustedproxy.proxies' => '0.0.0.0/0,::/0']);

        $this->probe()->assertOk()->assertJson(['ip' => '203.0.113.7', 'secure' => true]);
    }
}
