<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class EnsurePermission
{
    public function handle(Request $request, Closure $next, string $permission): mixed
    {
        $user = Auth::user();

        if ($user && in_array($user->account_status, ['suspended', 'pending_deletion'], true)) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'account_suspended', 'message' => 'This account is suspended.'],
                'meta' => ['api_version' => 'v1'],
            ], 403);
        }

        // The super admin owns the system and can do everything.
        if ($user && $user->role === 'super_admin') {
            return $next($request);
        }

        if (! $user || ! $user->assignedRole
            || ! $user->assignedRole->permissions()->where('key', $permission)->exists()) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'forbidden', 'message' => 'Insufficient permissions.'],
                'meta' => ['api_version' => 'v1'],
            ], 403);
        }

        return $next($request);
    }
}
