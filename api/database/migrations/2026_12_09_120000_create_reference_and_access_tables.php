<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('key', 32)->unique();
            $table->string('label', 80);
            $table->boolean('is_admin')->default(false);
            $table->timestamps();
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('role_permissions', function (Blueprint $table) {
            $table->foreignId('role_id')->constrained()->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained()->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->primary(['role_id', 'permission_id']);
        });

        Schema::create('recipe_categories', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 64)->unique();
            $table->string('name', 80)->unique();
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('sort_order')->unique();
            $table->timestamps();
        });

        Schema::create('measurement_units', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('label', 80);
            $table->string('symbol', 32)->nullable();
            $table->string('dimension', 32)->nullable();
            $table->timestamps();
        });

        Schema::create('ingredients', function (Blueprint $table) {
            $table->id();
            $table->string('canonical_name', 255);
            $table->string('normalized_name', 255)->unique();
            $table->text('description')->nullable();
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->timestamps();
        });

        $now = now();

        DB::table('roles')->insert([
            ['key' => 'customer', 'label' => 'Customer', 'is_admin' => false, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'super_admin', 'label' => 'Super Admin', 'is_admin' => true, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'content_admin', 'label' => 'Content Admin', 'is_admin' => true, 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'support_admin', 'label' => 'Support Admin', 'is_admin' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('recipe_categories')->insert([
            ['slug' => 'brinjal', 'name' => 'Brinjal', 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'chicken', 'name' => 'Chicken', 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'jackfruit', 'name' => 'Jackfruit', 'sort_order' => 3, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'parippu', 'name' => 'Parippu', 'sort_order' => 4, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'potato', 'name' => 'Potato', 'sort_order' => 5, 'created_at' => $now, 'updated_at' => $now],
            ['slug' => 'pumpkin', 'name' => 'Pumpkin', 'sort_order' => 6, 'created_at' => $now, 'updated_at' => $now],
        ]);

        Schema::table('users', function (Blueprint $table) {
            $table->foreign('role')->references('key')->on('roles')->restrictOnDelete()->restrictOnUpdate();
            $table->enum('account_status', ['active', 'suspended', 'pending_deletion'])->default('active');
            $table->timestamp('suspended_at')->nullable();
            $table->timestamp('deletion_requested_at')->nullable();
            $table->timestamp('scheduled_deletion_at')->nullable();
            $table->index(['account_status', 'scheduled_deletion_at'], 'users_account_deletion_index');
        });

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement(
                "ALTER TABLE users ADD CONSTRAINT users_account_lifecycle_check CHECK (
                    (account_status = 'suspended' AND suspended_at IS NOT NULL OR account_status <> 'suspended' AND suspended_at IS NULL)
                    AND
                    (account_status = 'pending_deletion' AND deletion_requested_at IS NOT NULL AND scheduled_deletion_at IS NOT NULL AND scheduled_deletion_at >= deletion_requested_at
                     OR account_status <> 'pending_deletion' AND deletion_requested_at IS NULL AND scheduled_deletion_at IS NULL)
                )"
            );
        }
    }

    public function down(): void
    {
        $hasNonDefaultUsers = DB::table('users')
            ->where('role', '<>', 'customer')
            ->orWhere('account_status', '<>', 'active')
            ->orWhereNotNull('suspended_at')
            ->orWhereNotNull('deletion_requested_at')
            ->orWhereNotNull('scheduled_deletion_at')
            ->exists();

        if ($hasNonDefaultUsers || DB::table('role_permissions')->exists()) {
            throw new LogicException('Cannot roll back database reference tables while assigned roles, permissions, or account lifecycle data exist.');
        }

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE users DROP CONSTRAINT users_account_lifecycle_check');
        }

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['role']);
            $table->dropIndex('users_account_deletion_index');
            $table->dropColumn([
                'account_status',
                'suspended_at',
                'deletion_requested_at',
                'scheduled_deletion_at',
            ]);
        });

        Schema::dropIfExists('role_permissions');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('recipe_categories');
        Schema::dropIfExists('measurement_units');
        Schema::dropIfExists('ingredients');
        Schema::dropIfExists('roles');
    }
};
