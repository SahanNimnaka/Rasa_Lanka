<?php

use App\Http\Responses\ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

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
                : '/login',
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Never reveal model class names or identifiers in API 404 messages.
        $exceptions->render(function (NotFoundHttpException $exception, Request $request) {
            if ($request->is('api', 'api/*') && $exception->getPrevious() instanceof ModelNotFoundException) {
                return response()->json(['message' => 'The requested resource was not found.'], 404);
            }

            return null;
        });

        // Integrity-constraint violations (SQLSTATE class 23) become a safe 409
        // without exposing SQL, table or constraint details.
        $exceptions->render(function (QueryException $exception, Request $request) {
            if ($request->is('api', 'api/*') && str_starts_with((string) $exception->getCode(), '23')) {
                return response()->json(['message' => 'The request conflicts with existing related data.'], 409);
            }

            return null;
        });

        $exceptions->shouldRenderJsonWhen(
            fn (Request $request, Throwable $exception): bool => $request->is('api', 'api/*') || $request->expectsJson(),
        );

        $exceptions->respond(function ($response, Throwable $exception, Request $request) {
            if (! $request->is('api', 'api/*') || ! $response instanceof JsonResponse || $response->getStatusCode() < 400) {
                return $response;
            }

            $status = $response->getStatusCode();
            $code = match ($status) {
                400 => 'bad_request',
                401 => 'unauthenticated',
                403 => 'forbidden',
                404 => 'not_found',
                405 => 'method_not_allowed',
                409 => 'conflict',
                413 => 'payload_too_large',
                415 => 'unsupported_media_type',
                419 => 'csrf_token_mismatch',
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

            $details = $data['errors'] ?? null;
            $message = is_string($data['message'] ?? null)
                ? $data['message']
                : 'Request failed.';

            $error = [
                'code' => $code,
                'message' => $message,
            ];

            if (is_array($details) && $details !== []) {
                $error['details'] = $details;
            }

            $response->setData([
                'success' => false,
                'error' => $error,
                'meta' => ['api_version' => ApiResponse::API_VERSION],
                'request_id' => $requestId,
            ]);
            $response->headers->set('X-Request-ID', $requestId);

            return $response;
        });
    })->create();
