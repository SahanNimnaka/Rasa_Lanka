<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\PasswordResetLinkRequest;
use App\Http\Requests\Auth\PasswordResetRequest;
use App\Http\Requests\Auth\RegisterRequest;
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
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class AuthController extends Controller
{
    private const PASSWORD_RESET_LINK_SENT = 'If the email address exists, a password reset link has been sent.';

    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = new User;
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->password = $data['password'];
        $user->role = User::ROLE_CUSTOMER;
        $user->save();

        return ApiResponse::item(new UserResource($user->refresh()), 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->safe()->only(['email', 'password']);

        if (! Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            throw new AuthenticationException('The provided credentials are incorrect.');
        }

        $user = $request->user();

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
        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
        ]);

        return ApiResponse::item(new UserResource($user->refresh()));
    }

    public function sendPasswordResetLink(PasswordResetLinkRequest $request): JsonResponse
    {
        $this->sendEmailSafely(fn () => Password::broker()->sendResetLink(
            $request->only('email')
        ));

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

    /**
     * Sends an email without letting a delivery failure change the response.
     * Otherwise a mail outage would turn "sent" into a 500 only for addresses
     * that exist (revealing which accounts exist) and would fail requests whose
     * data was already saved. The failure is reported to the logs; the user can
     * ask for the email again.
     */
    private function sendEmailSafely(callable $send): void
    {
        try {
            $send();
        } catch (TransportExceptionInterface $e) {
            report($e);
        }
    }
}
