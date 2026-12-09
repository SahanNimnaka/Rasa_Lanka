<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
        $middleware->redirectGuestsTo(
            fn (Request $request): ?string => $request->is('api', 'api/*') || $request->expectsJson()
                ? null
                : route('login'),
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request, \Throwable $exception): bool => $request->is('api', 'api/*') || $request->expectsJson(),
        );

        $exceptions->respond(function ($response, \Throwable $exception, Request $request) {
            if (! $request->is('api', 'api/*') || ! $response instanceof JsonResponse || $response->getStatusCode() < 400) {
                return $response;
            }

            $status = $response->getStatusCode();
            $code = match ($status) {
                400 => 'bad_request',
                401 => 'unauthenticated',
                403 => 'forbidden',
                404 => 'not_found',
                409 => 'conflict',
                413 => 'payload_too_large',
                415 => 'unsupported_media_type',
                422 => 'validation_failed',
                429 => 'too_many_requests',
                default => $status >= 500 ? 'internal_server_error' : 'request_failed',
            };
            $requestId = (string) Str::uuid();

            if ($response->isServerError()) {
                $data = ['message' => 'An unexpected error occurred.'];
            } else {
                $data = $response->getData(true);
            }

            if (! is_array($data)) {
                $data = ['message' => 'Request failed.'];
            }

            unset($data['exception'], $data['file'], $data['line'], $data['trace']);
            $data['code'] = $code;
            $data['request_id'] = $requestId;

            $response->setData($data);
            $response->headers->set('X-Request-ID', $requestId);

            return $response;
        });
    })->create();
