<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PendingMfa
{
    public function handle(Request $request, Closure $next): Response
    {
        $userId = $request->session()->get('pending_mfa_user_id');

        if (! is_int($userId) && ! is_string($userId)) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'unauthenticated', 'message' => 'No pending MFA session.'],
                'meta' => ['api_version' => 'v1'],
            ], 401);
        }

        $request->attributes->set('pending_mfa_user_id', (int) $userId);

        return $next($request);
    }
}
