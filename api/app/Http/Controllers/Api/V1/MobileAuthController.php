<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\PersonalAccessToken;

class MobileAuthController extends Controller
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

        return ApiResponse::item(new UserResource($user->refresh()), 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->safe()->only(['email', 'password']);

        if (! Auth::guard('web')->attempt($credentials)) {
            throw new AuthenticationException('The provided credentials are incorrect.');
        }

        $user = $request->user();

        $token = $user->createToken('mobile');

        $accessToken = $token->accessToken;
        $expiresIn = $accessToken->expires_at
            ? $accessToken->expires_at->diffInMinutes(now())->value
            : (int) config('sanctum.expiration', 60);

        return ApiResponse::item([
            'access_token' => $token->plainTextToken,
            'token_type' => 'Bearer',
            'expires_in' => $expiresIn,
            'user' => (new UserResource($user))->resolve(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $bearerToken = $request->bearerToken();

        if ($bearerToken !== null) {
            $token = PersonalAccessToken::findToken($bearerToken);

            if ($token) {
                $token->delete();
            }
        }

        return ApiResponse::item([
            'message' => 'Logged out.',
        ]);
    }
}
