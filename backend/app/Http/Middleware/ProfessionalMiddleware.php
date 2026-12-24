<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class ProfessionalMiddleware
{
    /**
     * Handle an incoming request — only allows professionals and admins.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! Auth::check()) {
            return response()->json([
                'message' => 'Unauthenticated. Please login to continue.',
            ], 401);
        }

        if (! in_array(Auth::user()->role, ['professional', 'admin'])) {
            return response()->json([
                'message' => 'Forbidden. Professional access required.',
            ], 403);
        }

        return $next($request);
    }
}
