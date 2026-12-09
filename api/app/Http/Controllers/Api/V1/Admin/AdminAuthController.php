<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\AdminRecoveryCode;
use App\Models\User;
use App\Services\TotpService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    private const MFA_RATE_LIMIT = 10;

    private const RECOVERY_CODE_COUNT = 8;

    public function login(Request $request)
    {
        $rateKey = 'admin.login.'.$request->ip();
        if (RateLimiter::tooManyAttempts($rateKey, 10)) {
            AdminActivityLog::create([
                'actor_id' => null,
                'action' => 'admin.login_rate_limited',
                'target_type' => 'ip',
                'target_id' => $request->ip(),
                'context' => ['email' => $request->input('email')],
            ]);
            throw ValidationException::withMessages([
                'email' => ['Too many login attempts. Please try again later.'],
            ]);
        }

        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            RateLimiter::hit($rateKey, 60);
            AdminActivityLog::create([
                'actor_id' => $user?->id,
                'action' => 'admin.login_failed',
                'target_type' => 'user',
                'target_id' => (string) ($user?->id ?? 'unknown'),
            ]);
            throw ValidationException::withMessages([
                'email' => ['Invalid credentials.'],
            ]);
        }

        RateLimiter::clear($rateKey);

        if (! $user->assignedRole || ! $user->assignedRole->is_admin) {
            AdminActivityLog::create([
                'actor_id' => $user->id,
                'action' => 'admin.login_denied',
                'target_type' => 'user',
                'target_id' => (string) $user->id,
            ]);
            throw ValidationException::withMessages([
                'email' => ['Admin access denied.'],
            ]);
        }

        $request->session()->flush();
        $request->session()->regenerate();
        $request->session()->put('pending_mfa_user_id', (int) $user->id);
        $request->session()->put('pending_mfa_email', $user->email);
        $request->session()->put('mfa_attempts', 0);

        AdminActivityLog::create([
            'actor_id' => $user->id,
            'action' => 'admin.login_initiated',
            'target_type' => 'user',
            'target_id' => (string) $user->id,
        ]);

        return response()->json([
            'success' => true,
            'data' => ['mfa_required' => true, 'email' => $user->email],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function mfaVerify(Request $request, TotpService $totp)
    {
        $userId = $request->session()->get('pending_mfa_user_id');
        if (! $userId) {
            return $this->unauthenticatedResponse('No pending MFA session.');
        }

        $rateKey = 'admin.mfa.verify.'.(string) $userId;
        if (RateLimiter::tooManyAttempts($rateKey, self::MFA_RATE_LIMIT)) {
            AdminActivityLog::create([
                'actor_id' => (int) $userId,
                'action' => 'mfa.verify_rate_limited',
                'target_type' => 'user',
                'target_id' => (string) $userId,
            ]);
            throw ValidationException::withMessages([
                'code' => ['Too many MFA attempts. Please try again later.'],
            ]);
        }

        $request->validate([
            'code' => ['required', 'string', 'size:6'],
        ]);

        $attempts = (int) $request->session()->get('mfa_attempts', 0) + 1;
        $request->session()->put('mfa_attempts', $attempts);

        $user = User::findOrFail((int) $userId);

        if (! $user->mfa_enabled || empty($user->mfa_secret)) {
            RateLimiter::hit($rateKey, 60);

            return $this->failureResponse('MFA not enrolled.');
        }

        $secret = decrypt((string) $user->mfa_secret);

        if (! $totp->verify($secret, $request->string('code'))) {
            RateLimiter::hit($rateKey, 60);
            AdminActivityLog::create([
                'actor_id' => $user->id,
                'action' => 'mfa.failed',
                'target_type' => 'user',
                'target_id' => (string) $user->id,
            ]);
            throw ValidationException::withMessages([
                'code' => ['Invalid MFA code.'],
            ]);
        }

        RateLimiter::clear($rateKey);
        $request->session()->forget(['pending_mfa_user_id', 'pending_mfa_email', 'mfa_attempts']);
        $request->session()->put('mfa_verified', true);
        $request->session()->put('auth_started_at', now()->timestamp);
        $request->session()->regenerate();
        Auth::login($user);

        AdminActivityLog::create([
            'actor_id' => $user->id,
            'action' => 'mfa.success',
            'target_type' => 'user',
            'target_id' => (string) $user->id,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'mfa_verified' => true,
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function mfaEnrol(Request $request, TotpService $totp)
    {
        $userId = $request->session()->get('pending_mfa_user_id');
        if (! $userId) {
            return $this->unauthenticatedResponse('No pending MFA session.');
        }

        $rateKey = 'admin.mfa.enrol.'.(string) $userId;
        if (RateLimiter::tooManyAttempts($rateKey, self::MFA_RATE_LIMIT)) {
            throw ValidationException::withMessages([
                'email' => ['Too many enrolment attempts. Please try again later.'],
            ]);
        }

        $user = User::findOrFail((int) $userId);

        if ($user->mfa_enabled) {
            throw ValidationException::withMessages([
                'email' => ['MFA is already enrolled.'],
            ]);
        }

        $secret = $totp->generateSecret();
        $user->update([
            'mfa_secret' => encrypt($secret),
            'mfa_enabled' => false,
            'mfa_confirmed_at' => null,
        ]);

        RateLimiter::hit($rateKey, 60);

        AdminActivityLog::create([
            'actor_id' => $user->id,
            'action' => 'mfa.enrol_initiated',
            'target_type' => 'user',
            'target_id' => (string) $user->id,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'secret' => $secret,
                'provisioning_uri' => $totp->provisioningUri($secret, $user->email),
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function mfaConfirm(Request $request, TotpService $totp)
    {
        $userId = $request->session()->get('pending_mfa_user_id');
        if (! $userId) {
            return $this->unauthenticatedResponse('No pending MFA session.');
        }

        $rateKey = 'admin.mfa.confirm.'.(string) $userId;
        if (RateLimiter::tooManyAttempts($rateKey, self::MFA_RATE_LIMIT)) {
            throw ValidationException::withMessages([
                'code' => ['Too many confirmation attempts. Please try again later.'],
            ]);
        }

        $request->validate([
            'code' => ['required', 'string', 'size:6'],
            'password' => ['required', 'string'],
        ]);

        $user = User::findOrFail((int) $userId);

        if (! Hash::check($request->string('password'), $user->password)) {
            RateLimiter::hit($rateKey, 60);
            throw ValidationException::withMessages([
                'password' => ['Invalid password.'],
            ]);
        }

        $secret = decrypt((string) $user->mfa_secret);
        if (! $totp->verify($secret, $request->string('code'))) {
            RateLimiter::hit($rateKey, 60);
            throw ValidationException::withMessages([
                'code' => ['Invalid MFA code.'],
            ]);
        }

        $codes = [];
        for ($i = 0; $i < self::RECOVERY_CODE_COUNT; $i++) {
            $code = strtoupper(bin2hex(random_bytes(16)));
            $codes[] = $code;
            AdminRecoveryCode::create([
                'user_id' => $user->id,
                'code_hash' => Hash::make($code),
            ]);
        }

        $user->update([
            'mfa_enabled' => true,
            'mfa_confirmed_at' => now(),
        ]);

        RateLimiter::clear($rateKey);
        $request->session()->forget(['pending_mfa_user_id', 'pending_mfa_email', 'mfa_attempts']);
        $request->session()->put('mfa_verified', true);
        $request->session()->put('auth_started_at', now()->timestamp);
        $request->session()->regenerate();
        Auth::login($user);

        AdminActivityLog::create([
            'actor_id' => $user->id,
            'action' => 'mfa.enrol_confirmed',
            'target_type' => 'user',
            'target_id' => (string) $user->id,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'mfa_enabled' => true,
                'recovery_codes' => $codes,
            ],
            'meta' => ['api_version' => 'v1'],
        ], 201);
    }

    public function mfaRecover(Request $request)
    {
        $userId = $request->session()->get('pending_mfa_user_id');
        if (! $userId) {
            return $this->unauthenticatedResponse('No pending MFA session.');
        }

        $rateKey = 'admin.mfa.recover.'.(string) $userId;
        if (RateLimiter::tooManyAttempts($rateKey, self::MFA_RATE_LIMIT)) {
            throw ValidationException::withMessages([
                'recovery_code' => ['Too many recovery attempts. Please try again later.'],
            ]);
        }

        $request->validate([
            'password' => ['required', 'string'],
            'recovery_code' => ['required', 'string'],
        ]);

        $user = User::findOrFail((int) $userId);

        if (! Hash::check($request->string('password'), $user->password)) {
            RateLimiter::hit($rateKey, 60);
            throw ValidationException::withMessages([
                'password' => ['Invalid password.'],
            ]);
        }

        $recovery = AdminRecoveryCode::query()
            ->where('user_id', $user->id)
            ->whereNull('used_at')
            ->orderBy('id')
            ->get();

        $matched = $recovery->first(fn ($r) => Hash::check($request->string('recovery_code'), $r->code_hash));

        if (! $matched) {
            RateLimiter::hit($rateKey, 60);
            AdminActivityLog::create([
                'actor_id' => $user->id,
                'action' => 'mfa.recovery_failed',
                'target_type' => 'user',
                'target_id' => (string) $user->id,
            ]);
            throw ValidationException::withMessages([
                'recovery_code' => ['Invalid recovery code.'],
            ]);
        }

        $matched->update(['used_at' => now()]);

        RateLimiter::clear($rateKey);
        $request->session()->forget(['pending_mfa_user_id', 'pending_mfa_email', 'mfa_attempts']);
        $request->session()->put('mfa_verified', true);
        $request->session()->put('auth_started_at', now()->timestamp);
        $request->session()->regenerate();
        Auth::login($user);

        AdminActivityLog::create([
            'actor_id' => $user->id,
            'action' => 'mfa.recovery_used',
            'target_type' => 'user',
            'target_id' => (string) $user->id,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'mfa_verified' => true,
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function logout(Request $request)
    {
        $actor = Auth::user();
        if ($actor) {
            AdminActivityLog::create([
                'actor_id' => $actor->id,
                'action' => 'admin.logout',
                'target_type' => 'user',
                'target_id' => (string) $actor->id,
            ]);
        }
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['success' => true, 'data' => null, 'meta' => ['api_version' => 'v1']]);
    }

    public function me(Request $request)
    {
        $user = Auth::user();

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'mfa_enabled' => (bool) $user->mfa_enabled,
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    private function unauthenticatedResponse(string $message)
    {
        return response()->json([
            'success' => false,
            'error' => ['code' => 'unauthenticated', 'message' => $message],
            'meta' => ['api_version' => 'v1'],
        ], 401);
    }

    private function failureResponse(string $message)
    {
        return response()->json([
            'success' => false,
            'error' => ['code' => 'validation_failed', 'message' => $message],
            'meta' => ['api_version' => 'v1'],
        ], 422);
    }
}
