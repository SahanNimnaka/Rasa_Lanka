<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\AdminActivityLog;
use App\Models\AdminRecoveryCode;
use App\Models\User;
use App\Services\TotpService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            AdminActivityLog::create([
                'actor_id' => $user?->id,
                'action' => 'admin.login_failed',
                'target_type' => 'user',
                'target_id' => (string) ($user?->id ?? 'unknown'),
            ]);
            throw ValidationException::withMessages(['email' => ['Invalid credentials.']]);
        }

        if (! $user->assignedRole || ! $user->assignedRole->is_admin) {
            AdminActivityLog::create([
                'actor_id' => $user->id,
                'action' => 'admin.login_denied',
                'target_type' => 'user',
                'target_id' => (string) $user->id,
            ]);
            throw ValidationException::withMessages(['email' => ['Admin access denied.']]);
        }

        if ($user->mfa_enabled) {
            $request->session()->put('pending_mfa_user_id', $user->id);

            return response()->json([
                'success' => true,
                'data' => ['mfa_required' => true],
                'meta' => ['api_version' => 'v1'],
            ]);
        }

        $request->session()->regenerate();
        auth()->login($user);

        AdminActivityLog::create([
            'actor_id' => $user->id,
            'action' => 'admin.login',
            'target_type' => 'user',
            'target_id' => (string) $user->id,
        ]);

        return response()->json([
            'success' => true,
            'data' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'role' => $user->role],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function logout(Request $request)
    {
        $actor = auth()->user();
        if ($actor) {
            AdminActivityLog::create([
                'actor_id' => $actor->id,
                'action' => 'admin.logout',
                'target_type' => 'user',
                'target_id' => (string) $actor->id,
            ]);
        }
        auth()->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['success' => true, 'data' => null, 'meta' => ['api_version' => 'v1']]);
    }

    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'success' => true,
            'data' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'role' => $user->role],
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function mfaVerify(Request $request, TotpService $totp)
    {
        $userId = $request->session()->get('pending_mfa_user_id');
        if (! $userId) {
            return response()->json(['success' => false, 'error' => ['code' => 'unauthenticated', 'message' => 'No pending MFA.'], 'meta' => ['api_version' => 'v1']], 401);
        }
        $request->validate(['code' => ['required', 'string', 'size:6']]);
        $user = User::findOrFail($userId);
        $secret = decrypt((string) $user->mfa_secret);
        if (! $totp->verify($secret, $request->string('code'))) {
            AdminActivityLog::create(['actor_id' => $user->id, 'action' => 'mfa.failed', 'target_type' => 'user', 'target_id' => (string) $user->id]);

            return response()->json(['success' => false, 'error' => ['code' => 'validation_failed', 'message' => 'Invalid MFA code.'], 'meta' => ['api_version' => 'v1']], 422);
        }
        $request->session()->forget('pending_mfa_user_id');
        $request->session()->regenerate();
        auth()->login($user);
        AdminActivityLog::create(['actor_id' => $user->id, 'action' => 'mfa.success', 'target_type' => 'user', 'target_id' => (string) $user->id]);

        return response()->json(['success' => true, 'data' => ['mfa_verified' => true], 'meta' => ['api_version' => 'v1']]);
    }

    public function mfaEnrol(Request $request, TotpService $totp)
    {
        $user = $request->user();
        if (! $user || ! $user->assignedRole?->is_admin) {
            return response()->json(['success' => false, 'error' => ['code' => 'forbidden', 'message' => 'Forbidden.'], 'meta' => ['api_version' => 'v1']], 403);
        }
        $secret = $totp->generateSecret();
        $user->update(['mfa_secret' => encrypt($secret), 'mfa_enabled' => false]);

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
        $user = $request->user();
        $request->validate(['code' => ['required', 'string', 'size:6']]);
        $secret = decrypt((string) $user->mfa_secret);
        if (! $totp->verify($secret, $request->string('code'))) {
            return response()->json(['success' => false, 'error' => ['code' => 'validation_failed', 'message' => 'Invalid code.'], 'meta' => ['api_version' => 'v1']], 422);
        }
        $user->update(['mfa_enabled' => true, 'mfa_confirmed_at' => now()]);

        return response()->json(['success' => true, 'data' => ['mfa_enabled' => true], 'meta' => ['api_version' => 'v1']]);
        $user->update(['mfa_enabled' => true, 'mfa_confirmed_at' => now()]);

        return response()->json(['success' => true, 'data' => ['mfa_enabled' => true], 'meta' => ['api_version' => 'v1']]);
        $user->update(['mfa_enabled' => true, 'mfa_confirmed_at' => now()]);
        for ($i = 0; $i < 8; $i++) {
            $code = strtoupper(bin2hex(random_bytes(5)));
            $codes[] = $code;
            AdminRecoveryCode::create(['user_id' => $user->id, 'code_hash' => Hash::make($code)]);
        }

        return response()->json(['success' => true, 'data' => ['mfa_enabled' => true, 'recovery_codes' => $codes], 'meta' => ['api_version' => 'v1']]);
    }

    public function mfaRecover(Request $request)
    {
        $userId = $request->session()->get('pending_mfa_user_id');
        if (! $userId) {
            return response()->json(['success' => false, 'error' => ['code' => 'unauthenticated', 'message' => 'No pending MFA.'], 'meta' => ['api_version' => 'v1']], 401);
        }
        $request->validate(['recovery_code' => ['required', 'string']]);
        $user = User::findOrFail($userId);
        $recovery = AdminRecoveryCode::query()->where('user_id', $user->id)->whereNull('used_at')->get()->first(fn ($r) => Hash::check($request->string('recovery_code'), $r->code_hash));
        if (! $recovery) {
            AdminActivityLog::create(['actor_id' => $user->id, 'action' => 'mfa.recovery_failed', 'target_type' => 'user', 'target_id' => (string) $user->id]);

            return response()->json(['success' => false, 'error' => ['code' => 'validation_failed', 'message' => 'Invalid recovery code.'], 'meta' => ['api_version' => 'v1']], 422);
        }
        $recovery->update(['used_at' => now()]);
        $request->session()->forget('pending_mfa_user_id');
        $request->session()->regenerate();
        auth()->login($user);
        AdminActivityLog::create(['actor_id' => $user->id, 'action' => 'mfa.recovery_used', 'target_type' => 'user', 'target_id' => (string) $user->id]);

        return response()->json(['success' => true, 'data' => ['mfa_verified' => true], 'meta' => ['api_version' => 'v1']]);
    }
}
