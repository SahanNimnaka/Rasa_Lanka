<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureMfaVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = Auth::user();

        if (! config('security.admin_mfa_required') || ! $user || ! $user->assignedRole?->is_admin) {
            return $next($request);
        }

        if (! $request->session()->get('mfa_verified')) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'forbidden', 'message' => 'MFA verification required.'],
                'meta' => ['api_version' => 'v1'],
            ], 403);
        }

        return $next($request);
    }
}
