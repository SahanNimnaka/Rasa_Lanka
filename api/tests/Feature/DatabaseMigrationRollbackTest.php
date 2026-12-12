<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DatabaseMigrationRollbackTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'database.connections.schema_rollback_test' => [
                'driver' => 'sqlite',
                'database' => ':memory:',
                'prefix' => '',
                'foreign_key_constraints' => true,
            ],
        ]);

        DB::purge('schema_rollback_test');
    }

    protected function tearDown(): void
    {
        DB::purge('schema_rollback_test');

        parent::tearDown();
    }

    /**
     * Rollback steps needed to undo $migration and everything after it. Counted from
     * the migration files so new migrations do not silently break these tests.
     */
    private function stepsBackTo(string $migration): int
    {
        $names = array_map(
            fn (string $path) => basename($path, '.php'),
            glob(database_path('migrations/*.php')) ?: [],
        );
        $this->assertContains($migration, $names, "Migration {$migration} not found.");

        return count(array_filter($names, fn (string $name) => strcmp($name, $migration) >= 0));
    }

    public function test_empty_step_two_schema_rolls_back_without_removing_m1_authentication(): void
    {
        $this->migrateFresh();

        $this->assertTrue(Schema::connection('schema_rollback_test')->hasTable('recipes'));
        $this->assertTrue(Schema::connection('schema_rollback_test')->hasTable('recipe_categories'));

        $this->assertSame(0, Artisan::call('migrate:rollback', [
            '--database' => 'schema_rollback_test',
            // Every migration from the first step-two migration onwards.
            '--step' => $this->stepsBackTo('2026_12_09_120000_create_reference_and_access_tables'),
            '--force' => true,
        ]));

        $schema = Schema::connection('schema_rollback_test');
        $this->assertFalse($schema->hasTable('recipes'));
        $this->assertFalse($schema->hasTable('recipe_categories'));
        $this->assertTrue($schema->hasTable('users'));
        $this->assertTrue($schema->hasColumn('users', 'role'));
    }

    public function test_rollback_refuses_to_drop_recipe_data(): void
    {
        $this->migrateFresh();

        $connection = DB::connection('schema_rollback_test');
        $categoryId = $connection->table('recipe_categories')->where('slug', 'brinjal')->value('id');
        $connection->table('recipes')->insert([
            'source_title' => 'Rollback protection fixture',
            'source_category_label' => 'Brinjal',
            'category_id' => $categoryId,
            'yield_basis' => 'unknown',
            'preparation_time_basis' => 'unknown',
            'cooking_time_basis' => 'unknown',
            'total_time_basis' => 'unknown',
            'validation_status' => 'unreviewed',
            'publication_status' => 'draft',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        try {
            Artisan::call('migrate:rollback', [
                '--database' => 'schema_rollback_test',
                // Far enough to reach the guarded admin_activity_logs migration.
            '--step' => $this->stepsBackTo('2026_12_09_120002_create_admin_activity_logs_table'),
                '--force' => true,
            ]);
            $this->fail('Rollback succeeded despite existing recipe data.');
        } catch (\LogicException $exception) {
            $this->assertStringContainsString('application, account, permission, or audit data exists', $exception->getMessage());
        }

        $this->assertTrue(Schema::connection('schema_rollback_test')->hasTable('recipes'));
        $this->assertTrue(Schema::connection('schema_rollback_test')->hasTable('admin_activity_logs'));
        $this->assertSame(1, $connection->table('recipes')->count());
    }

    private function migrateFresh(): void
    {
        $this->assertSame(0, Artisan::call('migrate:fresh', [
            '--database' => 'schema_rollback_test',
            '--force' => true,
        ]));
    }
}
