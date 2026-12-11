<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\AdminRecoveryCode;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Services\TotpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    private const LOGIN_RATE_LIMIT = 10;

    private const MFA_RATE_LIMIT = 10;

    private const RECOVERY_CODE_COUNT = 8;

    private function loginRateKeyIp(Request $request): string
    {
        return 'admin.login.ip.'.$request->ip();
    }

    private function loginRateKeyAccount(Request $request): string
    {
        $email = trim((string) $request->input('email'));
        if ($email === '') {
            return 'admin.login.account.unknown';
        }

        return 'admin.login.account.'.sha1($email);
    }

    public function login(Request $request)
    {
        $rateKeyIp = $this->loginRateKeyIp($request);
        $rateKeyAccount = $this->loginRateKeyAccount($request);

        if (RateLimiter::tooManyAttempts($rateKeyIp, self::LOGIN_RATE_LIMIT)
            || RateLimiter::tooManyAttempts($rateKeyAccount, self::LOGIN_RATE_LIMIT)) {
            AdminActivityLog::create([
                'actor_id' => null,
                'action' => 'admin.login_rate_limited',
                'target_type' => 'ip',
                'target_id' => $request->ip(),
                'context' => ['email' => $request->input('email')],
            ]);
            throw ValidationException::withMessages([
                'email' => ['Invalid credentials.'],
            ]);
        }

        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        $authFailed = ! $user || ! Hash::check($credentials['password'], $user->password);
        if ($authFailed) {
            RateLimiter::hit($rateKeyIp, 60);
            RateLimiter::hit($rateKeyAccount, 60);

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

        RateLimiter::clear($rateKeyIp);
        RateLimiter::clear($rateKeyAccount);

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

        if (in_array($user->account_status, ['suspended', 'pending_deletion'], true)) {
            AdminActivityLog::create([
                'actor_id' => $user->id,
                'action' => 'admin.login_denied',
                'target_type' => 'user',
                'target_id' => (string) $user->id,
                'context' => ['reason' => 'account_'.$user->account_status],
            ]);
            throw ValidationException::withMessages([
                'email' => ['This admin account is suspended.'],
            ]);
        }

        if (! config('security.admin_mfa_required')) {
            $request->session()->flush();
            $request->session()->regenerate();
            $request->session()->put('mfa_verified', true);
            $request->session()->put('auth_started_at', now()->timestamp);
            Auth::login($user);

            AdminActivityLog::create([
                'actor_id' => $user->id,
                'action' => 'admin.login_success',
                'target_type' => 'user',
                'target_id' => (string) $user->id,
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'mfa_required' => false,
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                ],
                'meta' => ['api_version' => 'v1'],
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

        $rateKeyIp = 'admin.mfa.verify.ip.'.$request->ip();
        $rateKeyUser = 'admin.mfa.verify.user.'.(string) $userId;

        if (RateLimiter::tooManyAttempts($rateKeyIp, self::MFA_RATE_LIMIT)
            || RateLimiter::tooManyAttempts($rateKeyUser, self::MFA_RATE_LIMIT)) {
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
            RateLimiter::hit($rateKeyIp, 60);
            RateLimiter::hit($rateKeyUser, 60);

            return $this->failureResponse('MFA not enrolled.');
        }

        $secret = decrypt((string) $user->mfa_secret);

        if (! $totp->verify($secret, $request->string('code'))) {
            RateLimiter::hit($rateKeyIp, 60);
            RateLimiter::hit($rateKeyUser, 60);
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

        RateLimiter::clear($rateKeyIp);
        RateLimiter::clear($rateKeyUser);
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

        $rateKeyIp = 'admin.mfa.enrol.ip.'.$request->ip();
        $rateKeyUser = 'admin.mfa.enrol.user.'.(string) $userId;

        if (RateLimiter::tooManyAttempts($rateKeyIp, self::MFA_RATE_LIMIT)
            || RateLimiter::tooManyAttempts($rateKeyUser, self::MFA_RATE_LIMIT)) {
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

        RateLimiter::hit($rateKeyIp, 60);
        RateLimiter::hit($rateKeyUser, 60);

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

        $rateKeyIp = 'admin.mfa.confirm.ip.'.$request->ip();
        $rateKeyUser = 'admin.mfa.confirm.user.'.(string) $userId;

        if (RateLimiter::tooManyAttempts($rateKeyIp, self::MFA_RATE_LIMIT)
            || RateLimiter::tooManyAttempts($rateKeyUser, self::MFA_RATE_LIMIT)) {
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
            RateLimiter::hit($rateKeyIp, 60);
            RateLimiter::hit($rateKeyUser, 60);
            throw ValidationException::withMessages([
                'password' => ['Invalid password.'],
            ]);
        }

        $secret = decrypt((string) $user->mfa_secret);
        if (! $totp->verify($secret, $request->string('code'))) {
            RateLimiter::hit($rateKeyIp, 60);
            RateLimiter::hit($rateKeyUser, 60);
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

        RateLimiter::clear($rateKeyIp);
        RateLimiter::clear($rateKeyUser);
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

        $rateKeyIp = 'admin.mfa.recover.ip.'.$request->ip();
        $rateKeyUser = 'admin.mfa.recover.user.'.(string) $userId;

        if (RateLimiter::tooManyAttempts($rateKeyIp, self::MFA_RATE_LIMIT)
            || RateLimiter::tooManyAttempts($rateKeyUser, self::MFA_RATE_LIMIT)) {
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
            RateLimiter::hit($rateKeyIp, 60);
            RateLimiter::hit($rateKeyUser, 60);
            throw ValidationException::withMessages([
                'password' => ['Invalid password.'],
            ]);
        }

        $matched = DB::transaction(function () use ($user, $request, $rateKeyIp, $rateKeyUser) {
            $recovery = AdminRecoveryCode::query()
                ->where('user_id', $user->id)
                ->whereNull('used_at')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            $matched = $recovery->first(fn ($r) => Hash::check($request->string('recovery_code'), $r->code_hash));

            if (! $matched) {
                RateLimiter::hit($rateKeyIp, 60);
                RateLimiter::hit($rateKeyUser, 60);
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

            return $matched;
        });

        RateLimiter::clear($rateKeyIp);
        RateLimiter::clear($rateKeyUser);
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

    public function assignRole(Request $request)
    {
        $actor = Auth::user();

        $request->validate([
            'target_user_id' => ['required', 'integer', 'exists:users,id'],
            'role_key' => ['required', 'string', 'in:super_admin,content_admin,support_admin,customer'],
        ]);

        $targetUser = User::query()->findOrFail($request->integer('target_user_id'));
        $requestedRole = $request->string('role_key');

        // Prevent self-escalation: an admin cannot change their own role to a higher privilege.
        if ($targetUser->id === $actor->id && $targetUser->role !== $requestedRole) {
            throw ValidationException::withMessages([
                'target_user_id' => ['You cannot change your own role.'],
            ]);
        }

        // Only super_admin can assign administrative roles.
        $adminRoles = ['super_admin', 'content_admin', 'support_admin'];
        if (in_array($requestedRole, $adminRoles, true) && $actor->role !== 'super_admin') {
            throw ValidationException::withMessages([
                'role_key' => ['Only super_admin can assign administrative roles.'],
            ]);
        }

        // Prevent customer from being elevated to admin by non-super_admin.
        if ($targetUser->role === 'customer' && in_array($requestedRole, $adminRoles, true) && $actor->role !== 'super_admin') {
            throw ValidationException::withMessages([
                'role_key' => ['Only super_admin can elevate a customer to an administrative role.'],
            ]);
        }

        $previousRole = $targetUser->role;
        $targetUser->update(['role' => $requestedRole]);

        AdminActivityLog::create([
            'actor_id' => $actor->id,
            'action' => 'role.assign',
            'target_type' => 'user',
            'target_id' => (string) $targetUser->id,
            'context' => [
                'previous_role' => $previousRole,
                'new_role' => $requestedRole,
                'target_email' => $targetUser->email,
            ],
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'user_id' => $targetUser->id,
                'previous_role' => $previousRole,
                'new_role' => $requestedRole,
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = Auth::user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email,'.$user->id],
        ]);

        $previousName = $user->name;
        $previousEmail = $user->email;

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
        ]);

        AdminActivityLog::create([
            'actor_id' => $user->id,
            'action' => 'admin.profile.update',
            'target_type' => 'user',
            'target_id' => (string) $user->id,
            'context' => [
                'previous_name' => $previousName,
                'previous_email' => $previousEmail,
                'new_name' => $validated['name'],
                'new_email' => $validated['email'],
            ],
        ]);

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

    public function changePassword(Request $request): JsonResponse
    {
        $user = Auth::user();

        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => [
                'required',
                'string',
                'confirmed',
                Password::min(8)->letters()->numbers(),
            ],
            'password_confirmation' => ['required', 'string'],
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            AdminActivityLog::create([
                'actor_id' => $user->id,
                'action' => 'admin.password_change_failed',
                'target_type' => 'user',
                'target_id' => (string) $user->id,
                'context' => ['reason' => 'incorrect_current_password'],
            ]);

            throw ValidationException::withMessages([
                'current_password' => ['The current password is incorrect.'],
            ]);
        }

        $user->update(['password' => Hash::make($validated['password'])]);

        // Invalidate ALL sessions for this user, including Sanctum stateful sessions.
        DB::table('sessions')->where('user_id', $user->id)->delete();

        AdminActivityLog::create([
            'actor_id' => $user->id,
            'action' => 'admin.password_change',
            'target_type' => 'user',
            'target_id' => (string) $user->id,
            'context' => ['sessions_revoked' => true],
        ]);

        return response()->json([
            'success' => true,
            'data' => ['message' => 'Password changed successfully. All sessions have been revoked.'],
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
                'role_label' => $user->assignedRole?->label,
                'mfa_enabled' => (bool) $user->mfa_enabled,
                'permissions' => $user->role === 'super_admin'
                    ? Permission::query()->orderBy('key')->pluck('key')->values()
                    : ($user->assignedRole
                        ? $user->assignedRole->permissions()->orderBy('key')->pluck('key')->values()
                        : []),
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
