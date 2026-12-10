<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->string('action', 100);
            $table->string('target_type', 100);
            $table->string('target_id', 100)->nullable();
            $table->string('request_id', 100)->nullable();
            $table->json('context')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['actor_id', 'created_at'], 'admin_activity_actor_time_index');
            $table->index(['target_type', 'target_id', 'created_at'], 'admin_activity_target_time_index');
            $table->index('request_id');
        });
    }

    public function down(): void
    {
        $hasAssignedAccountState = DB::table('users')
            ->where('role', '<>', 'customer')
            ->orWhere('account_status', '<>', 'active')
            ->orWhereNotNull('suspended_at')
            ->orWhereNotNull('deletion_requested_at')
            ->orWhereNotNull('scheduled_deletion_at')
            ->exists();
        $hasRecipeData = false;

        foreach (['recipe_validation_reviews', 'recipe_media', 'recipe_instructions', 'recipe_ingredients', 'recipe_sources', 'recipes'] as $table) {
            $hasRecipeData = $hasRecipeData || DB::table($table)->exists();
        }

        if (
            DB::table('admin_activity_logs')->exists()
            || DB::table('role_permissions')->exists()
            || $hasAssignedAccountState
            || $hasRecipeData
        ) {
            throw new LogicException('Cannot roll back the Step 2 schema while application, account, permission, or audit data exists.');
        }

        Schema::dropIfExists('admin_activity_logs');
    }
};
