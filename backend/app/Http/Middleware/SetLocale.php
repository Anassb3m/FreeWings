<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $locale = $this->resolveLocale($request);

        app()->setLocale($locale);

        /** @var Response $response */
        $response = $next($request);
        $response->headers->set('Content-Language', $locale);

        return $response;
    }

    private function resolveLocale(Request $request): string
    {
        $supported = config('localization.supported', ['en']);
        $requested = $request->query('locale')
            ?: $request->header('X-FreeWings-Locale')
            ?: $request->getPreferredLanguage($supported);

        $locale = strtolower(substr((string) $requested, 0, 2));

        return in_array($locale, $supported, true)
            ? $locale
            : config('localization.fallback', 'en');
    }
}
