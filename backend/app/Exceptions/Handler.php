<?php

namespace App\Exceptions;

use App\Services\SentryReporter;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Validation\ValidationException;
use Throwable;

class Handler extends ExceptionHandler
{
    /**
     * The list of the inputs that are never flashed to the session on validation exceptions.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /**
     * Register the exception handling callbacks for the application.
     */
    public function register(): void
    {
        $this->reportable(function (Throwable $e) {
            app(SentryReporter::class)->captureException($e, [
                'request_id' => request()?->attributes->get('request_id'),
                'user_id' => request()?->user()?->getAuthIdentifier(),
                'user_role' => request()?->user()?->role,
            ], request());
        });
    }

    public function render($request, Throwable $exception)
    {
        $request->attributes->set('exception_class', $exception::class);

        if ($request->expectsJson()) {
            return match (true) {
                $exception instanceof ModelNotFoundException => response()->json([
                    'message' => 'Resource not found.',
                ], 404),

                $exception instanceof ValidationException => response()->json([
                    'message' => 'Validation failed.',
                    'errors' => $exception->errors(),
                ], 422),

                $exception instanceof AuthenticationException => response()->json([
                    'message' => 'Unauthenticated.',
                ], 401),

                $exception instanceof AuthorizationException => response()->json([
                    'message' => 'Unauthorized.',
                ], 403),

                $exception instanceof ThrottleRequestsException => response()->json([
                    'message' => 'Too Many Attempts.',
                ], 429)->withHeaders($exception->getHeaders()),

                default => response()->json([
                    'message' => app()->isProduction()
                        ? 'An unexpected error occurred.'
                        : $exception->getMessage(),
                    'request_id' => $request->attributes->get('request_id'),
                ], 500),
            };
        }

        return parent::render($request, $exception);
    }
}
