<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Permission;
use App\Models\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Roles and what each one may do. The super admin role always keeps every
 * permission, so the system can never lose its owner.
 */
class RoleController extends Controller
{
    private const BUILT_IN = ['customer', 'super_admin', 'content_admin', 'support_admin'];

    public function index(): JsonResponse
    {
        $roles = Role::query()->with('permissions:id,key')->withCount('users')->orderBy('id')->get();

        return response()->json([
            'success' => true,
            'data' => [
                'roles' => $roles->map(fn (Role $r) => $this->present($r))->values(),
                'permissions' => Permission::query()->orderBy('key')->get(['key', 'description']),
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'key' => ['required', 'string', 'max:32', 'regex:/^[a-z][a-z0-9_]*$/', 'unique:roles,key'],
            'label' => ['required', 'string', 'max:80'],
            'is_admin' => ['required', 'boolean'],
            'permissions' => ['array'],
            'permissions.*' => ['string', 'exists:permissions,key'],
        ]);

        $role = DB::transaction(function () use ($data): Role {
            $role = new Role;
            $role->forceFill(['key' => $data['key'], 'label' => $data['label'], 'is_admin' => $data['is_admin']])->save();
            $this->syncPermissions($role, $data['permissions'] ?? []);
            $this->log('role.create', $role, ['permissions' => $data['permissions'] ?? []]);

            return $role;
        });

        return response()->json([
            'success' => true,
            'data' => $this->present($role->load('permissions:id,key')->loadCount('users')),
            'meta' => ['api_version' => 'v1'],
        ], 201);
    }

    public function update(Request $request, Role $role): JsonResponse
    {
        $data = $request->validate([
            'label' => ['sometimes', 'string', 'max:80'],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', 'exists:permissions,key'],
        ]);

        if ($role->key === 'super_admin' && array_key_exists('permissions', $data)) {
            throw ValidationException::withMessages(['permissions' => ['The super admin always has every permission.']]);
        }
        if ($role->key === 'customer' && ! empty($data['permissions'])) {
            throw ValidationException::withMessages(['permissions' => ['Customers cannot have admin permissions.']]);
        }

        DB::transaction(function () use ($role, $data): void {
            if (isset($data['label'])) {
                $role->forceFill(['label' => $data['label']])->save();
            }
            if (array_key_exists('permissions', $data)) {
                $this->syncPermissions($role, $data['permissions']);
            }
            $this->log('role.update', $role, ['label' => $role->label, 'permissions' => $data['permissions'] ?? null]);
        });

        return response()->json([
            'success' => true,
            'data' => $this->present($role->fresh()->load('permissions:id,key')->loadCount('users')),
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function destroy(Role $role)
    {
        if (in_array($role->key, self::BUILT_IN, true)) {
            throw ValidationException::withMessages(['role' => ['Built-in roles cannot be deleted.']]);
        }
        if ($role->users()->exists()) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'conflict', 'message' => 'Move the users in this role to another role first.'],
                'meta' => ['api_version' => 'v1'],
            ], 409);
        }

        DB::transaction(function () use ($role): void {
            $this->log('role.delete', $role, []);
            $role->permissions()->detach();
            $role->delete();
        });

        return response()->noContent();
    }

    /**
     * @param  list<string>  $keys
     */
    private function syncPermissions(Role $role, array $keys): void
    {
        $ids = Permission::query()->whereIn('key', $keys)->pluck('id');
        $role->permissions()->syncWithPivotValues($ids, ['created_at' => now()]);
    }

    /**
     * @return array<string, mixed>
     */
    private function present(Role $role): array
    {
        return [
            'id' => $role->id,
            'key' => $role->key,
            'label' => $role->label,
            'is_admin' => (bool) $role->is_admin,
            'built_in' => in_array($role->key, self::BUILT_IN, true),
            'users_count' => $role->users_count ?? 0,
            'permissions' => $role->permissions->pluck('key')->sort()->values(),
        ];
    }

    /**
     * @param  array<string, mixed>  $context
     */
    private function log(string $action, Role $role, array $context): void
    {
        AdminActivityLog::create([
            'actor_id' => Auth::id(),
            'action' => $action,
            'target_type' => 'role',
            'target_id' => $role->key,
            'context' => $context,
        ]);
    }
}
