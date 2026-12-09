<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class ApiAuthenticationTest extends TestCase
{
    public function test_unauthenticated_api_request_with_json_accept_header_returns_json_401(): void
    {
        $response = $this->getJson('/api/v1/user');

        $response
            ->assertUnauthorized()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated')
            ->assertJsonPath('error.message', 'Unauthenticated.')
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertRequestIdIsUuidAndMatchesHeader($response);
    }

    public function test_unauthenticated_api_request_without_accept_header_returns_json_401(): void
    {
        $response = $this->get('/api/v1/user');

        $response
            ->assertUnauthorized()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'unauthenticated')
            ->assertJsonPath('error.message', 'Unauthenticated.')
            ->assertJsonPath('meta.api_version', 'v1');

        $this->assertRequestIdIsUuidAndMatchesHeader($response);
    }

    public function test_api_server_errors_do_not_expose_debug_details(): void
    {
        config([
            'app.debug' => true,
            'logging.default' => 'null',
        ]);

        Route::get('/api/v1/testing/internal-error', function () {
            throw new \RuntimeException('Internal failure details');
        });

        $response = $this->get('/api/v1/testing/internal-error');

        $response
            ->assertServerError()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'internal_server_error')
            ->assertJsonPath('error.message', 'An unexpected error occurred.')
            ->assertJsonPath('meta.api_version', 'v1')
            ->assertJsonMissingPath('error.details')
            ->assertJsonMissingPath('trace')
            ->assertJsonMissingPath('exception')
            ->assertJsonMissingPath('file')
            ->assertJsonMissingPath('line')
            ->assertDontSee('Internal failure details');

        $this->assertRequestIdIsUuidAndMatchesHeader($response);
    }

    public function test_cors_preflight_allows_configured_local_spa_with_credentials(): void
    {
        $this->withHeaders([
            'Origin' => 'http://localhost:5173',
            'Access-Control-Request-Method' => 'GET',
            'Access-Control-Request-Headers' => 'X-XSRF-TOKEN',
        ])->options('/api/v1/user')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }

    public function test_local_customer_origin_is_stateful_and_admin_origin_remains_unconfigured(): void
    {
        $statefulDomains = config('sanctum.stateful');

        $this->assertContains('localhost:5173', $statefulDomains);
        $this->assertNotContains('localhost:5174', $statefulDomains);
        $this->assertDoesNotMatchRegularExpression('/https?:\/\//', implode(',', $statefulDomains));
        $this->assertSame(['http://localhost:5173'], config('cors.allowed_origins'));
    }

    public function test_cors_preflight_does_not_allow_unconfigured_origins(): void
    {
        $response = $this->withHeaders([
            'Origin' => 'https://attacker.example',
            'Access-Control-Request-Method' => 'GET',
        ])->options('/api/v1/user');

        $response
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');

        $this->assertNotSame(
            'https://attacker.example',
            $response->headers->get('Access-Control-Allow-Origin'),
        );
    }

    private function assertRequestIdIsUuidAndMatchesHeader(TestResponse $response): void
    {
        $requestId = $response->json('request_id');

        $this->assertIsString($requestId);
        $this->assertMatchesRegularExpression(
            '/\A[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\z/i',
            $requestId,
        );
        $response->assertHeader('X-Request-ID', $requestId);
    }
}
