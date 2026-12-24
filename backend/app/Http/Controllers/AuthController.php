<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $fields = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users',
            'role' => 'required|in:traveler,professional',
            'company_name' => 'nullable|required_if:role,professional|string|max:255',
            'professional_type' => 'nullable|required_if:role,professional|string|max:100',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = DB::transaction(function () use ($fields, $request) {
            $user = User::create(collect($fields)->only(['name', 'email', 'role', 'password'])->all());

            if ($user->isProfessional()) {
                $user->professional()->create([
                    'company_name' => $request->input('company_name', $user->name),
                    'professional_type' => $request->input('professional_type', 'guide'),
                    'verification_status' => 'unverified',
                ]);
            }

            event(new \Illuminate\Auth\Events\Registered($user));

            return $user->load(['profile', 'professional']);
        });

        $token = $user->createToken($user->name);

        return response()->json([
            'user' => $this->authUserPayload($user, $request),
            'token' => $token->plainTextToken,
        ], 201);
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'The provided credentials are incorrect.',
            ], 401);
        }

        if ($user->isSuspended()) {
            return response()->json([
                'message' => 'This account has been suspended. Contact FreeWings support for review.',
            ], 403);
        }

        // Keep existing tokens to support multi-device sessions.
        // Tokens are individually revoked on logout via currentAccessToken()->delete().
        $token = $user->createToken('auth_token');

        return response()->json([
            'user' => $this->authUserPayload($user->load(['profile', 'professional']), $request),
            'token' => $token->plainTextToken,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Successfully logged out.',
        ]);
    }

    public function me(Request $request)
    {
        return new UserResource($request->user()->load(['profile', 'professional']));
    }

    private function authUserPayload(User $user, Request $request): array
    {
        return [
            ...(new UserResource($user))->resolve($request),
            'email' => $user->email,
        ];
    }

    public function sendVerificationEmail(Request $request)
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email is already verified.']);
        }

        $request->user()->sendEmailVerificationNotification();

        return response()->json(['message' => 'Verification link sent.']);
    }

    public function verifyEmail(Request $request, $id, $hash)
    {
        $user = User::findOrFail($id);

        if (! hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
            return response()->json(['message' => 'Invalid verification link.'], 403);
        }

        if ($user->hasVerifiedEmail()) {
            return redirect(config('app.frontend_url', 'http://localhost:5173') . '/?verified=1');
        }

        if ($user->markEmailAsVerified()) {
            event(new \Illuminate\Auth\Events\Verified($user));
        }

        return redirect(config('app.frontend_url', 'http://localhost:5173') . '/?verified=1');
    }

    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => 'required|email']);

        $status = \Illuminate\Support\Facades\Password::sendResetLink(
            $request->only('email')
        );

        return $status === \Illuminate\Support\Facades\Password::RESET_LINK_SENT
            ? response()->json(['message' => __($status)])
            : response()->json(['message' => __($status)], 400);
    }

    public function resetPassword(Request $request)
    {
        $request->validate([
            'token' => 'required',
            'email' => 'required|email',
            'password' => 'required|min:8|confirmed',
        ]);

        $status = \Illuminate\Support\Facades\Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password)
                ])->setRememberToken(\Illuminate\Support\Str::random(60));

                $user->save();
                event(new \Illuminate\Auth\Events\PasswordReset($user));
            }
        );

        return $status === \Illuminate\Support\Facades\Password::PASSWORD_RESET
            ? response()->json(['message' => __($status)])
            : response()->json(['message' => __($status)], 400);
    }
}
