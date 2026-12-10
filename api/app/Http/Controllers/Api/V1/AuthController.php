<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\PasswordResetLinkRequest;
use App\Http\Requests\Auth\PasswordResetRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResendVerificationEmailRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = new User;
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->password = $data['password'];
        $user->role = User::ROLE_CUSTOMER;
        $user->save();

        $user->sendEmailVerificationNotification();

        return ApiResponse::item(new UserResource($user->refresh()), 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->safe()->only(['email', 'password']);

        if (! Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            throw new AuthenticationException('The provided credentials are incorrect.');
        }

        $request->session()->regenerate();
        $request->session()->put('auth_started_at', now()->timestamp);

        return ApiResponse::item(new UserResource($request->user()));
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return ApiResponse::item(null);
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::item(new UserResource($request->user()));
    }

    public function verifyEmail(Request $request, string $id, string $hash): JsonResponse
    {
        $user = User::findOrFail($id);

        if (! hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
            throw new AuthenticationException('The provided verification link is invalid.');
        }

        if (! is_null($user->email_verified_at)) {
            return ApiResponse::item([
                'message' => 'Email already verified.',
            ]);
        }

        $user->markEmailAsVerified();

        return ApiResponse::item([
            'message' => 'Email verified successfully.',
        ]);
    }

    public function resendVerificationEmail(ResendVerificationEmailRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        if (! $user) {
            return ApiResponse::item([
                'message' => 'If the email address exists, a verification email has been sent.',
            ]);
        }

        if (! is_null($user->email_verified_at)) {
            return ApiResponse::item([
                'message' => 'Email already verified.',
            ]);
        }

        $user->sendEmailVerificationNotification();

        return ApiResponse::item([
            'message' => 'Verification email sent.',
        ]);
    }

    public function sendPasswordResetLink(PasswordResetLinkRequest $request): JsonResponse
    {
        $status = Password::broker()->sendResetLink(
            $request->only('email')
        );

        if ($status === Password::RESET_LINK_SENT) {
            return ApiResponse::item([
                'message' => 'Password reset link sent.',
            ]);
        }

        return ApiResponse::item([
            'message' => 'If the email address exists, a password reset link has been sent.',
        ]);
    }

    public function resetPassword(PasswordResetRequest $request): JsonResponse
    {
        $status = Password::broker()->reset(
            $request->only('email', 'token', 'password', 'password_confirmation'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                ])->save();
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return ApiResponse::item([
                'message' => 'Password reset successfully.',
            ]);
        }

        throw new AuthenticationException('The provided password reset token is invalid.');
    }
}
