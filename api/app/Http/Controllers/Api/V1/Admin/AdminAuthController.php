<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\User;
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
}
