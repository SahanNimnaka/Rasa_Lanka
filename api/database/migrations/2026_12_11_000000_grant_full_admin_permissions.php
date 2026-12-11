<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Adds the permissions needed to run the whole system from the admin app
 * (user accounts, categories, ingredient deletion, roles) and gives the
 * super admin every permission that exists.
 */
return new class extends Migration
{
    private const NEW_PERMISSIONS = [
        'users.view' => 'View every account, customers and admins.',
        'users.manage' => 'Create, edit, suspend and delete accounts.',
        'categories.create' => 'Create recipe categories.',
        'categories.delete' => 'Delete empty recipe categories.',
        'ingredients.delete' => 'Delete unused ingredients.',
        'roles.view' => 'View roles and their permissions.',
    ];

    private const EXTRA_GRANTS = [
        'content_admin' => ['categories.create', 'categories.delete', 'ingredients.delete'],
        'support_admin' => ['users.view'],
    ];

    public function up(): void
    {
        $now = now();

        foreach (self::NEW_PERMISSIONS as $key => $description) {
            DB::table('permissions')->insertOrIgnore([
                'key' => $key, 'description' => $description, 'created_at' => $now, 'updated_at' => $now,
            ]);
        }

        $superAdminId = DB::table('roles')->where('key', 'super_admin')->value('id');
        if ($superAdminId) {
            foreach (DB::table('permissions')->pluck('id') as $permissionId) {
                DB::table('role_permissions')->insertOrIgnore([
                    'role_id' => $superAdminId, 'permission_id' => $permissionId, 'created_at' => $now,
                ]);
            }
        }

        foreach (self::EXTRA_GRANTS as $roleKey => $permissionKeys) {
            $roleId = DB::table('roles')->where('key', $roleKey)->value('id');
            if (! $roleId) {
                continue;
            }
            foreach ($permissionKeys as $permissionKey) {
                $permissionId = DB::table('permissions')->where('key', $permissionKey)->value('id');
                DB::table('role_permissions')->insertOrIgnore([
                    'role_id' => $roleId, 'permission_id' => $permissionId, 'created_at' => $now,
                ]);
            }
        }
    }

    public function down(): void
    {
        $ids = DB::table('permissions')->whereIn('key', array_keys(self::NEW_PERMISSIONS))->pluck('id');
        DB::table('role_permissions')->whereIn('permission_id', $ids)->delete();
        DB::table('permissions')->whereIn('id', $ids)->delete();
    }
};
