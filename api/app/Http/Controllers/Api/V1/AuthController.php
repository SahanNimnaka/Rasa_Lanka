<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\PasswordResetLinkRequest;
use App\Http\Requests\Auth\PasswordResetRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResendVerificationEmailRequest;
use App\Http\Requests\Customer\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    private const INVALID_VERIFICATION_LINK = 'The provided verification link is invalid or has expired.';

    private const RESEND_VERIFICATION_SENT = 'If the email address exists, a verification email has been sent.';

    private const PASSWORD_RESET_LINK_SENT = 'If the email address exists, a password reset link has been sent.';

    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = new User;
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->password = $data['password'];
        $user->role = User::ROLE_CUSTOMER;
        if (! config('security.customer_email_verification_required')) {
            $user->email_verified_at = now();
        }
        $user->save();

        if (config('security.customer_email_verification_required')) {
            $user->sendEmailVerificationNotification();
        }

        return ApiResponse::item(new UserResource($user->refresh()), 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->safe()->only(['email', 'password']);

        if (! Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            throw new AuthenticationException('The provided credentials are incorrect.');
        }

        $user = $request->user();

        if (config('security.customer_email_verification_required') && ! $user->hasVerifiedEmail()) {
            Auth::guard('web')->logout();

            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'unauthenticated',
                    'message' => 'Email address not verified. Please verify your email before logging in.',
                ],
                'meta' => ['api_version' => ApiResponse::API_VERSION],
                'request_id' => (string) Str::uuid(),
            ], 403);
        }

        $request->session()->regenerate();
        $request->session()->put('auth_started_at', now()->timestamp);

        return ApiResponse::item(new UserResource($request->user()));
    }

    public function logout(Request $request): JsonResponse
    {
        $accessToken = $request->user()?->currentAccessToken();
        if ($accessToken instanceof PersonalAccessToken) {
            $accessToken->delete();
        }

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

    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validated();

        $previousName = $user->name;
        $previousEmail = $user->email;
        $emailChanged = $previousEmail !== $validated['email'];

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
        ]);

        if ($emailChanged) {
            $user->update(['email_verified_at' => null]);
            $user->sendEmailVerificationNotification();
        }

        return ApiResponse::item(new UserResource($user->refresh()));
    }

    public function verifyEmail(Request $request, string $id, string $hash): JsonResponse
    {
        // Links are signed relative to the API path (see User::sendEmailVerificationNotification),
        // so the check does not depend on the host the customer app uses to reach the API.
        if (! $request->hasValidSignature(false)) {
            throw new AuthenticationException(self::INVALID_VERIFICATION_LINK);
        }

        $user = User::find($id);

        // A signed link for an account that no longer exists, or whose email changed after
        // the link was issued, is reported exactly like an invalid link.
        if (! $user || ! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            throw new AuthenticationException(self::INVALID_VERIFICATION_LINK);
        }

        if ($user->hasVerifiedEmail()) {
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

        if ($user && ! $user->hasVerifiedEmail()) {
            $user->sendEmailVerificationNotification();
        }

        // One response for unknown, unverified and already-verified addresses (no account enumeration).
        return ApiResponse::item([
            'message' => self::RESEND_VERIFICATION_SENT,
        ]);
    }

    public function sendPasswordResetLink(PasswordResetLinkRequest $request): JsonResponse
    {
        Password::broker()->sendResetLink(
            $request->only('email')
        );

        // The broker status (sent, unknown user, throttled) is deliberately not revealed.
        return ApiResponse::item([
            'message' => self::PASSWORD_RESET_LINK_SENT,
        ]);
    }

    public function resetPassword(PasswordResetRequest $request): JsonResponse
    {
        $status = Password::broker()->reset(
            $request->only('email', 'token', 'password', 'password_confirmation'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                // Approved session policy (P3-06): a password change revokes existing sessions,
                // so a reset also signs out anyone holding the old credentials.
                DB::table('sessions')->where('user_id', $user->getKey())->delete();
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
