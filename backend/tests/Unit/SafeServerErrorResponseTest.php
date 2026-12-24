<?php

namespace Tests\Unit;

use App\Http\Controllers\Controller;
use Exception;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class SafeServerErrorResponseTest extends TestCase
{
    public function test_server_error_response_logs_exception_without_leaking_message(): void
    {
        Log::spy();

        $controller = new class extends Controller
        {
            public function expose(Exception $exception)
            {
                return $this->serverErrorResponse($exception, 'Safe public message');
            }
        };

        $response = $controller->expose(new Exception('database password leaked in stack detail'));
        $payload = $response->getData(true);

        $this->assertSame(500, $response->getStatusCode());
        $this->assertSame(['message' => 'Safe public message'], $payload);
        $this->assertArrayNotHasKey('error', $payload);

        Log::shouldHaveReceived('error')
            ->once()
            ->with('Safe public message', \Mockery::on(
                fn (array $context) => ($context['exception'] ?? null) instanceof Exception
            ));
    }
}
