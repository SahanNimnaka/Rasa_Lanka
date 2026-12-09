<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

class RequireStatefulSession
{
    /**
     * Reject session-writing auth requests that did not arrive through the
     * Sanctum stateful frontend middleware.
     */
    public function handle(Request $request, Closure $next): mixed
    {
        if (! $request->attributes->get('sanctum') || ! $request->hasSession()) {
            throw new BadRequestHttpException(
                'A stateful browser session is required for this endpoint.',
            );
        }

        return $next($request);
    }
}
