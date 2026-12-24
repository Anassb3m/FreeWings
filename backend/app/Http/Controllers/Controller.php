<?php

namespace App\Http\Controllers;

use App\Models\ModerationLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller as BaseController;
use Illuminate\Support\Facades\Log;
use App\Rules\LocalizedText;
use Throwable;

class Controller extends BaseController
{
    use AuthorizesRequests, ValidatesRequests;

    protected function normalizeImageUrls(array $validated): array
    {
        if (isset($validated['image_url']) && ! isset($validated['image_urls'])) {
            $validated['image_urls'] = [$validated['image_url']];
        }

        unset($validated['image_url']);

        return $validated;
    }

    protected function safeSort(string $requested, array $allowed, string $fallback = 'created_at'): string
    {
        return in_array($requested, $allowed, true) ? $requested : $fallback;
    }

    protected function requiredLocalizedText(?int $max = null): array
    {
        return ['required', new LocalizedText($max)];
    }

    protected function sometimesLocalizedText(?int $max = null): array
    {
        return ['sometimes', new LocalizedText($max)];
    }

    protected function nullableLocalizedText(?int $max = null): array
    {
        return ['nullable', new LocalizedText($max)];
    }

    protected function serverErrorResponse(Throwable $exception, string $message, int $status = 500): JsonResponse
    {
        Log::error($message, [
            'exception' => $exception,
        ]);

        return response()->json([
            'message' => $message,
        ], $status);
    }

    protected function auditAdminAction(
        Request $request,
        string $actionType,
        Model $target,
        string $status,
        ?string $notes = null
    ): ModerationLog {
        return ModerationLog::create([
            'action_type' => $actionType,
            'target_type' => $target::class,
            'target_id' => (string) $target->getKey(),
            'moderator_id' => $request->user()->id,
            'status' => $status,
            'notes' => $notes,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);
    }
}
