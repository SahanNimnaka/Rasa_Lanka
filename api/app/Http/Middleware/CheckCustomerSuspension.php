<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckCustomerSuspension
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (
            $user &&
            $user->role === 'customer' &&
            $user->account_status === 'suspended'
        ) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'forbidden',
                    'message' => 'Account is suspended. Contact support.',
                ],
                'meta' => ['api_version' => 'v1'],
            ], 403);
        }

        return $next($request);
    }
}
