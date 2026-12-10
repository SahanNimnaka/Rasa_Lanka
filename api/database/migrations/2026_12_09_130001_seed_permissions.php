<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $permissions = [
            'dashboard.view', 'customers.view', 'customers.suspend',
            'recipes.view', 'recipes.create', 'recipes.update', 'recipes.archive', 'recipes.publish',
            'ingredients.view', 'ingredients.create', 'ingredients.update',
            'categories.view', 'categories.update_display',
            'media.view', 'media.upload', 'media.delete', 'media.publish',
            'settings.view', 'settings.update', 'audit.view', 'roles.manage',
            'admin.profile.view', 'admin.profile.update',
        ];
        $now = now();
        foreach ($permissions as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key, 'created_at' => $now, 'updated_at' => $now]);
        }

        $map = [
            'super_admin' => $permissions,
            'content_admin' => ['dashboard.view', 'admin.profile.view', 'admin.profile.update', 'recipes.view', 'recipes.create', 'recipes.update', 'recipes.archive', 'recipes.publish', 'ingredients.view', 'ingredients.create', 'ingredients.update', 'categories.view', 'categories.update_display', 'media.view', 'media.upload', 'media.delete', 'media.publish'],
            'support_admin' => ['dashboard.view', 'admin.profile.view', 'admin.profile.update', 'customers.view'],
        ];

        foreach ($map as $roleKey => $perms) {
            $roleId = DB::table('roles')->where('key', $roleKey)->value('id');
            foreach ($perms as $permKey) {
                $permId = DB::table('permissions')->where('key', $permKey)->value('id');
                DB::table('role_permissions')->insertOrIgnore(['role_id' => $roleId, 'permission_id' => $permId, 'created_at' => $now]);
            }
        }
    }

    public function down(): void
    {
        DB::table('role_permissions')->delete();
        DB::table('permissions')->delete();
    }
};
