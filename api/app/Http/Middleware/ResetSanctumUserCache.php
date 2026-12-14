<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Clear the cached authenticated user on the Sanctum RequestGuard before each
 * request so the bearer token is re-authenticated against the current request.
 *
 * Root cause: Laravel caches Auth guard instances as singletons. RequestGuard::
 * user() caches $this->user after the first call, and setRequest() only updates
 * $this->request without clearing $this->user. Sanctum's configureGuard() calls
 * app()->refresh('request', $guard, 'setRequest') which updates the request but
 * leaves the stale cached user. Across sequential requests, the wrong bearer
 * token owner can be resolved.
 *
 * forgetUser() (from GuardHelpers) clears $this->user so the next user() call
 * re-authenticates via Sanctum's Guard::__invoke(), preserving token expiration
 * and ability checks.
 */
class ResetSanctumUserCache
{
    public function handle(Request $request, Closure $next): Response
    {
        auth('sanctum')->forgetUser();

        return $next($request);
    }
}
