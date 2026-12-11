<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AdminUserResource;
use App\Models\AdminActivityLog;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/**
 * Every account in the system, customers and admins, managed from the
 * admin app. Guard rails: you cannot lock yourself out, the last active
 * super admin always stays, and only a super admin hands out admin roles.
 */
class UserController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'role' => ['nullable', 'string', 'max:32'],
            'type' => ['nullable', 'in:customer,admin'],
            'account_status' => ['nullable', 'in:active,suspended,pending_deletion'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = User::query()->with('assignedRole')->withCount(['savedRecipes', 'recipeHistory']);

        if (! empty($validated['search'])) {
            $term = mb_strtolower($validated['search']);
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(name) LIKE ?', ["%{$term}%"])
                    ->orWhereRaw('LOWER(email) LIKE ?', ["%{$term}%"]);
            });
        }
        if (! empty($validated['role'])) {
            $query->where('role', $validated['role']);
        }
        if (! empty($validated['type'])) {
            $adminRoles = Role::query()->where('is_admin', true)->pluck('key');
            $validated['type'] === 'admin'
                ? $query->whereIn('role', $adminRoles)
                : $query->whereNotIn('role', $adminRoles);
        }
        if (! empty($validated['account_status'])) {
            $query->where('account_status', $validated['account_status']);
        }

        return AdminUserResource::collection(
            $query->orderByDesc('created_at')->orderByDesc('id')->paginate($validated['per_page'] ?? 15)
        );
    }

    public function show(User $user)
    {
        $user->load(['assignedRole', 'adminActivityLogs' => fn ($q) => $q->orderByDesc('created_at')->limit(10)])
            ->loadCount(['savedRecipes', 'recipeHistory']);

        return new AdminUserResource($user);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)->letters()->numbers()],
            'role' => ['required', 'string', Rule::exists('roles', 'key')],
            'account_status' => ['nullable', 'in:active,suspended'],
        ]);

        $this->ensureCanAssignRole($data['role']);

        $user = DB::transaction(function () use ($data): User {
            $status = $data['account_status'] ?? 'active';
            $user = new User([
                'name' => $data['name'],
                'email' => mb_strtolower($data['email']),
                'password' => $data['password'],
                'role' => $data['role'],
                'account_status' => $status,
                'suspended_at' => $status === 'suspended' ? now() : null,
            ]);
            // Accounts made by an admin are trusted: no verification email.
            $user->forceFill(['email_verified_at' => now()])->save();

            $this->log('user.create', $user, ['email' => $user->email, 'role' => $user->role]);

            return $user;
        });

        return (new AdminUserResource($user->load('assignedRole')))->response()->setStatusCode(201);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:80'],
            'email' => ['sometimes', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'nullable', 'string', Password::min(8)->letters()->numbers()],
            'role' => ['sometimes', 'string', Rule::exists('roles', 'key')],
            'account_status' => ['sometimes', 'in:active,suspended'],
        ]);

        $isSelf = $user->id === Auth::id();

        if (isset($data['role']) && $data['role'] !== $user->role) {
            if ($isSelf) {
                throw ValidationException::withMessages(['role' => ['You cannot change your own role.']]);
            }
            $this->ensureCanAssignRole($data['role']);
            $this->ensureCanManageAdmin($user);
            if ($user->role === 'super_admin') {
                $this->ensureAnotherActiveSuperAdmin($user, 'role');
            }
        }

        if (isset($data['account_status']) && $data['account_status'] !== $user->account_status) {
            if ($isSelf) {
                throw ValidationException::withMessages(['account_status' => ['You cannot suspend your own account.']]);
            }
            $this->ensureCanManageAdmin($user);
            if ($data['account_status'] === 'suspended' && $user->role === 'super_admin') {
                $this->ensureAnotherActiveSuperAdmin($user, 'account_status');
            }
        }

        if (! $isSelf && (isset($data['email']) || ! empty($data['password']))) {
            $this->ensureCanManageAdmin($user);
        }

        $before = $user->only(['name', 'email', 'role', 'account_status']);

        DB::transaction(function () use ($data, $user, $before): void {
            if (array_key_exists('password', $data) && empty($data['password'])) {
                unset($data['password']);
            }
            if (isset($data['email'])) {
                $data['email'] = mb_strtolower($data['email']);
            }
            if (isset($data['account_status'])) {
                $data['suspended_at'] = $data['account_status'] === 'suspended' ? ($user->suspended_at ?? now()) : null;
            }

            $user->update($data);

            $changes = [];
            foreach ($before as $field => $old) {
                if ($user->{$field} !== $old) {
                    $changes[$field] = ['from' => $old, 'to' => $user->{$field}];
                }
            }
            if (isset($data['password'])) {
                $changes['password'] = 'changed';
            }

            $this->log('user.update', $user, ['email' => $user->email, 'changes' => $changes]);
        });

        return new AdminUserResource($user->fresh()->load('assignedRole')->loadCount(['savedRecipes', 'recipeHistory']));
    }

    public function destroy(User $user)
    {
        if ($user->id === Auth::id()) {
            throw ValidationException::withMessages(['user' => ['You cannot delete your own account.']]);
        }
        $this->ensureCanManageAdmin($user);
        if ($user->role === 'super_admin') {
            $this->ensureAnotherActiveSuperAdmin($user, 'user');
        }

        DB::transaction(function () use ($user): void {
            $this->log('user.delete', $user, ['email' => $user->email, 'role' => $user->role]);
            DB::table('personal_access_tokens')
                ->where('tokenable_type', User::class)
                ->where('tokenable_id', $user->id)
                ->delete();
            DB::table('sessions')->where('user_id', $user->id)->delete();
            $user->delete();
        });

        return response()->noContent();
    }

    private function ensureCanAssignRole(string $roleKey): void
    {
        $isAdminRole = Role::query()->where('key', $roleKey)->value('is_admin');
        if ($isAdminRole && Auth::user()->role !== 'super_admin') {
            throw ValidationException::withMessages(['role' => ['Only a super admin can give out admin roles.']]);
        }
    }

    private function ensureCanManageAdmin(User $target): void
    {
        if ($target->assignedRole?->is_admin && Auth::user()->role !== 'super_admin') {
            throw ValidationException::withMessages(['user' => ['Only a super admin can change another admin account.']]);
        }
    }

    private function ensureAnotherActiveSuperAdmin(User $target, string $field): void
    {
        $others = User::query()
            ->where('role', 'super_admin')
            ->where('account_status', 'active')
            ->whereKeyNot($target->id)
            ->exists();

        if (! $others) {
            throw ValidationException::withMessages([$field => ['The system must keep at least one active super admin.']]);
        }
    }

    /**
     * @param  array<string, mixed>  $context
     */
    private function log(string $action, User $target, array $context): void
    {
        AdminActivityLog::create([
            'actor_id' => Auth::id(),
            'action' => $action,
            'target_type' => 'user',
            'target_id' => (string) $target->id,
            'context' => $context,
        ]);
    }
}
