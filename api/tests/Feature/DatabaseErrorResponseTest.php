<?php

namespace Tests\Feature;

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Route;
use RuntimeException;
use Tests\TestCase;

/**
 * A database failure must never reach the client as a stack trace. It used
 * to be returned as HTTP 200 text containing every frame, file path and the
 * SQL error, even with APP_DEBUG=false.
 */
class DatabaseErrorResponseTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['app.debug' => false]);

        $fail = function (): never {
            throw new QueryException('pgsql', 'select * from secret_table', [], new RuntimeException('SQLSTATE[08006] connection refused'));
        };
        Route::get('/api/v1/__db-failure', $fail);
        Route::get('/__db-failure', $fail);
    }

    public function test_api_database_errors_return_a_generic_500_json_error(): void
    {
        $response = $this->getJson('/api/v1/__db-failure');

        $response->assertStatus(500)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'internal_server_error')
            ->assertJsonPath('error.message', 'An unexpected error occurred.');
        $this->assertStringNotContainsString('secret_table', $response->getContent());
        $this->assertStringNotContainsString('SQLSTATE', $response->getContent());
        $this->assertStringNotContainsString('#0 ', $response->getContent());
    }

    public function test_web_database_errors_return_a_500_without_details(): void
    {
        $response = $this->get('/__db-failure');

        $response->assertStatus(500);
        $this->assertStringNotContainsString('secret_table', $response->getContent());
        $this->assertStringNotContainsString('SQLSTATE', $response->getContent());
    }
}
