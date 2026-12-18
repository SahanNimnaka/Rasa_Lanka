<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * The SnapDeploy container connects as the restricted runtime role and must
 * never run migrations on start-up (decision P4-04). Migrations are run by
 * hand, as postgres through pgsql_migrator, after a verified pg_dump backup.
 * These tests only read files in the repository.
 */
class DeploymentStartupTest extends TestCase
{
    /** The entrypoint's commands, without comment lines. */
    private function entrypointCommands(): string
    {
        $script = (string) file_get_contents(base_path('docker/entrypoint.sh'));
        $this->assertNotSame('', $script);

        return implode("\n", array_filter(
            preg_split('/\R/', $script),
            fn (string $line): bool => ! str_starts_with(ltrim($line), '#'),
        ));
    }

    public function test_container_start_up_never_runs_migrations(): void
    {
        $commands = $this->entrypointCommands();

        $this->assertDoesNotMatchRegularExpression('/artisan\s+(migrate|db:seed|db:wipe)\b/', $commands);
        $this->assertStringNotContainsString('RUN_MIGRATIONS', $commands);
        $this->assertDoesNotMatchRegularExpression('/\bmigrat/i', $commands);
    }

    public function test_container_start_up_keeps_the_scheduler_and_apache(): void
    {
        $commands = $this->entrypointCommands();

        $this->assertStringContainsString('php artisan optimize', $commands);
        $this->assertMatchesRegularExpression('/if \[ "\$\{RUN_SCHEDULER:-true\}" = "true" \]/', $commands);
        $this->assertMatchesRegularExpression('/setpriv --reuid=www-data --regid=www-data --init-groups \\\\\R\s+php artisan schedule:work --no-interaction &/', $commands);
        $this->assertMatchesRegularExpression('/^exec apache2-foreground$/m', $commands);
    }

    public function test_image_does_not_run_migrations_either(): void
    {
        $dockerfile = (string) file_get_contents(base_path('Dockerfile'));

        $this->assertMatchesRegularExpression('/^ENTRYPOINT \["docker\/entrypoint\.sh"\]$/m', $dockerfile);
        $this->assertDoesNotMatchRegularExpression('/\bmigrat/i', $dockerfile);
    }

    public function test_snapdeploy_manifest_has_no_migration_switch(): void
    {
        $manifest = (string) file_get_contents(base_path('../deploy/snapdeploy.env.example'));

        $this->assertStringNotContainsString('RUN_MIGRATIONS', $manifest);
        $this->assertDoesNotMatchRegularExpression('/artisan\s+migrate/', $manifest);
        $this->assertMatchesRegularExpression('/^RUN_SCHEDULER=true$/m', $manifest);
    }

    public function test_env_example_has_no_migration_switch(): void
    {
        $example = (string) file_get_contents(base_path('.env.example'));

        $this->assertStringNotContainsString('RUN_MIGRATIONS', $example);
        $this->assertStringContainsString('# RUN_SCHEDULER=true', $example);
    }
}
