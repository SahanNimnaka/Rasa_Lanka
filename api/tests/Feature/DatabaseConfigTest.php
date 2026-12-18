<?php

namespace Tests\Feature;

use Illuminate\Database\Connectors\PostgresConnector;
use Illuminate\Support\ConfigurationUrlParser;
use ReflectionMethod;
use Tests\TestCase;

/**
 * Production connects to Supabase's Session Pooler as the restricted runtime
 * role with SSL verify-full; migrations use pgsql_migrator. These tests read
 * config/database.php under chosen environment values and build the
 * PostgreSQL DSN without ever opening a connection.
 */
class DatabaseConfigTest extends TestCase
{
    private const SUPABASE = [
        'DB_CONNECTION' => 'pgsql',
        'DB_URL' => '',
        'DB_MIGRATION_URL' => '',
        'DB_HOST' => 'aws-0-ap-southeast-1.pooler.example.test',
        'DB_PORT' => '5432',
        'DB_DATABASE' => 'postgres',
        'DB_USERNAME' => 'rasalanka_app.projectref',
        'DB_PASSWORD' => 'runtime-secret',
        'DB_MIGRATION_USERNAME' => 'postgres.projectref',
        'DB_MIGRATION_PASSWORD' => 'migration-secret',
        'DB_SSLMODE' => 'verify-full',
        'DB_SSLROOTCERT' => '/var/www/html/docker/supabase-ca.crt',
    ];

    /** @var array<string, array{server: mixed, env: mixed, putenv: string|false}> */
    private array $saved = [];

    protected function tearDown(): void
    {
        foreach ($this->saved as $key => $old) {
            $this->restore($key, $old);
        }
        $this->saved = [];

        parent::tearDown();
    }

    /** Sets (or, with null, removes) environment values for this test only. */
    private function withEnv(array $values): void
    {
        foreach ($values as $key => $value) {
            $this->saved[$key] ??= ['server' => $_SERVER[$key] ?? null, 'env' => $_ENV[$key] ?? null, 'putenv' => getenv($key)];
            if ($value === null) {
                unset($_SERVER[$key], $_ENV[$key]);
                putenv($key);
            } else {
                $_SERVER[$key] = $_ENV[$key] = $value;
                putenv("{$key}={$value}");
            }
        }
    }

    private function restore(string $key, array $old): void
    {
        if ($old['server'] === null) {
            unset($_SERVER[$key]);
        } else {
            $_SERVER[$key] = $old['server'];
        }

        if ($old['env'] === null) {
            unset($_ENV[$key]);
        } else {
            $_ENV[$key] = $old['env'];
        }

        putenv($old['putenv'] === false ? $key : "{$key}={$old['putenv']}");
    }

    /** The connections as config/database.php defines them under the current environment. */
    private function connections(): array
    {
        return (require config_path('database.php'))['connections'];
    }

    /** The DSN Laravel would hand to PDO, after DB_URL handling. */
    private function dsn(array $connection): string
    {
        $config = (new ConfigurationUrlParser)->parseConfiguration($connection);

        return (new ReflectionMethod(PostgresConnector::class, 'getDsn'))->invoke(new PostgresConnector, $config);
    }

    private function productionVariablesAbsent(): void
    {
        $this->withEnv(array_fill_keys(['DB_SSLROOTCERT', 'DB_SSLMODE', 'DB_HOST', 'DB_PORT', 'DB_DATABASE', 'DB_USERNAME', 'DB_PASSWORD', 'DB_MIGRATION_USERNAME', 'DB_MIGRATION_PASSWORD', 'DB_URL', 'DB_MIGRATION_URL'], null));
    }

    public function test_runtime_connection_reads_the_supabase_pooler_settings(): void
    {
        $this->withEnv(self::SUPABASE);
        $pgsql = $this->connections()['pgsql'];

        $this->assertSame('aws-0-ap-southeast-1.pooler.example.test', $pgsql['host']);
        $this->assertSame('5432', (string) $pgsql['port']);
        $this->assertSame('postgres', $pgsql['database']);
        $this->assertSame('rasalanka_app.projectref', $pgsql['username']);
        $this->assertSame('runtime-secret', $pgsql['password']);
        $this->assertSame('verify-full', $pgsql['sslmode']);
        $this->assertSame('/var/www/html/docker/supabase-ca.crt', $pgsql['sslrootcert']);
        $this->assertSame('public', $pgsql['search_path']);
    }

    public function test_migration_connection_uses_the_privileged_role_on_the_same_server(): void
    {
        $this->withEnv(self::SUPABASE);
        $connections = $this->connections();
        $migrator = $connections['pgsql_migrator'];

        $this->assertSame('postgres.projectref', $migrator['username']);
        $this->assertSame('migration-secret', $migrator['password']);
        $this->assertNotSame($connections['pgsql']['username'], $migrator['username']);
        foreach (['host', 'port', 'database', 'sslmode', 'sslrootcert'] as $key) {
            $this->assertSame($connections['pgsql'][$key], $migrator[$key], $key);
        }
    }

    public function test_verify_full_and_the_ca_certificate_reach_both_connection_strings(): void
    {
        $this->withEnv(self::SUPABASE);
        $connections = $this->connections();

        foreach (['pgsql', 'pgsql_migrator'] as $name) {
            $dsn = $this->dsn($connections[$name]);
            $this->assertStringContainsString('host=aws-0-ap-southeast-1.pooler.example.test', $dsn, $name);
            $this->assertStringContainsString('port=5432', $dsn, $name);
            $this->assertStringContainsString("dbname='postgres'", $dsn, $name);
            $this->assertStringContainsString('sslmode=verify-full', $dsn, $name);
            $this->assertStringContainsString('sslrootcert=/var/www/html/docker/supabase-ca.crt', $dsn, $name);
            // Credentials go to PDO separately, never into the DSN.
            $this->assertStringNotContainsString('secret', $dsn, $name);
        }
    }

    public function test_local_postgresql_is_unchanged_without_the_production_variables(): void
    {
        $this->productionVariablesAbsent();
        $connections = $this->connections();

        foreach (['pgsql', 'pgsql_migrator'] as $name) {
            $connection = $connections[$name];
            $this->assertNull($connection['sslrootcert'], $name);
            $this->assertSame('prefer', $connection['sslmode'], $name);
            $this->assertSame('127.0.0.1', $connection['host'], $name);
            $this->assertSame('5432', (string) $connection['port'], $name);

            $dsn = $this->dsn($connection);
            $this->assertStringNotContainsString('sslrootcert', $dsn, $name);
            $this->assertStringContainsString('sslmode=prefer', $dsn, $name);
        }
        $this->assertSame('root', $connections['pgsql']['username']);
        $this->assertSame('rasalanka_migrator', $connections['pgsql_migrator']['username']);
    }

    public function test_sqlite_is_unaffected_by_the_postgresql_ssl_settings(): void
    {
        $this->productionVariablesAbsent();
        $without = $this->connections()['sqlite'];
        $this->withEnv(['DB_SSLMODE' => 'verify-full', 'DB_SSLROOTCERT' => '/var/www/html/docker/supabase-ca.crt']);
        $withSsl = $this->connections()['sqlite'];

        $this->assertSame($without, $withSsl);
        $this->assertArrayNotHasKey('sslrootcert', $without);
        $this->assertArrayNotHasKey('sslmode', $without);
        // The test suite itself still runs on in-memory SQLite.
        $this->assertSame('sqlite', config('database.default'));
    }

    /** The non-secret SnapDeploy manifest, parsed into KEY => value pairs. */
    private function snapdeployManifest(): array
    {
        $manifest = (string) file_get_contents(base_path('../deploy/snapdeploy.env.example'));
        $values = [];

        foreach (preg_split('/\R/', $manifest) as $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }
            [$key, $value] = array_pad(explode('=', $line, 2), 2, '');
            $values[trim($key)] = trim($value);
        }

        return $values;
    }

    public function test_snapdeploy_manifest_uses_the_session_pooler_without_secrets(): void
    {
        $manifest = (string) file_get_contents(base_path('../deploy/snapdeploy.env.example'));
        $values = $this->snapdeployManifest();

        foreach ([
            'DB_CONNECTION' => 'pgsql',
            'DB_PORT' => '5432',
            'DB_DATABASE' => 'postgres',
            'DB_SSLMODE' => 'verify-full',
            'DB_SSLROOTCERT' => '/var/www/html/docker/supabase-ca.crt',
        ] as $key => $value) {
            $this->assertSame($value, $values[$key] ?? null, $key);
        }

        // The host, role and password are entered in SnapDeploy, never committed.
        $this->assertArrayHasKey('DB_HOST', $values);
        $this->assertArrayHasKey('DB_USERNAME', $values);
        $this->assertArrayHasKey('DB_PASSWORD', $values);
        // The pooler suffix and role prefix are public; the project reference is not.
        $this->assertSame('<project-ref>.pooler.supabase.com', $values['DB_HOST']);
        $this->assertSame('rasalanka_app.<project-ref>', $values['DB_USERNAME']);
        $this->assertMatchesRegularExpression('/^<[^>]+>$/', $values['DB_PASSWORD'], 'DB_PASSWORD');

        $this->assertArrayNotHasKey('DB_URL', $values);
        // No concrete pooler host, project URL or project reference (20 letters).
        $this->assertDoesNotMatchRegularExpression('/aws-\d+-|\.supabase\.co\b|(postgres|rasalanka_app)\.[a-z]{20}\b/', $manifest);
    }
}
