<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsurePermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = Auth::user();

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
