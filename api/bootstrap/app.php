<?php

use App\Http\Responses\ApiResponse;
use Illuminate\Database\QueryException;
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

        // Hosts such as Render terminate HTTPS at a load balancer. Set
        // TRUSTED_PROXIES=* (or a comma-separated list) there so URLs,
        // secure cookies and rate-limit client IPs use the forwarded values.
        $trustedProxies = trim((string) env('TRUSTED_PROXIES', ''));
        if ($trustedProxies !== '') {
            $middleware->trustProxies(
                at: $trustedProxies === '*' ? '*' : array_map('trim', explode(',', $trustedProxies)),
            );
        }
        $middleware->redirectGuestsTo(
            fn (Request $request): ?string => $request->is('api', 'api/*') || $request->expectsJson()
                ? null
                : '/login',
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request, Throwable $exception): bool => $request->is('api', 'api/*') || $request->expectsJson(),
        );

        $exceptions->render(function (QueryException $exception, Request $request) {
            if (! $request->is('api', 'api/*') && ! $request->expectsJson()) {
                return $exception;
            }

            $message = $exception->getMessage();
            $isForeignKey = str_contains($message, 'foreign key constraint') || str_contains($message, 'violates foreign key');
            $isUnique = str_contains($message, 'unique constraint') || str_contains($message, 'already exists') || str_contains($message, 'duplicate');

            if ($isForeignKey || $isUnique) {
                return response()->json([
                    'success' => false,
                    'error' => [
                        'code' => 'conflict',
                        'message' => 'The requested operation conflicts with existing data.',
                    ],
                    'meta' => ['api_version' => ApiResponse::API_VERSION],
                    'request_id' => (string) Str::uuid(),
                ], 409)->header('X-Request-ID', (string) Str::uuid());
            }

            return $exception;
        });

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
