<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnforceAbsoluteSessionLifetime
{
    private const ABSOLUTE_LIFETIME_SECONDS = 8 * 60 * 60;

    public function handle(Request $request, Closure $next): Response
    {
        // Bearer-token (mobile) requests have no session; the absolute
        // lifetime policy only applies to stateful session authentication.
        if (! $request->hasSession()) {
            return $next($request);
        }

        $authenticatedAt = $request->session()->get('auth_started_at');

        if (! is_int($authenticatedAt)) {
            $request->session()->put('auth_started_at', now()->timestamp);

            return $next($request);
        }

        if (now()->timestamp - $authenticatedAt >= self::ABSOLUTE_LIFETIME_SECONDS) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            throw new AuthenticationException('Unauthenticated.');
        }

        return $next($request);
    }
}
