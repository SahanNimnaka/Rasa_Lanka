<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnforceIdleSessionLifetime
{
    private const IDLE_LIFETIME_SECONDS = 15 * 60;

    public function handle(Request $request, Closure $next): Response
    {
        $lastActivity = $request->session()->get('last_activity');

        if (! is_int($lastActivity)) {
            $request->session()->put('last_activity', now()->timestamp);

            return $next($request);
        }

        if (now()->timestamp - $lastActivity >= self::IDLE_LIFETIME_SECONDS) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            throw new AuthenticationException('Session expired due to inactivity.');
        }

        return $next($request);
    }
}
