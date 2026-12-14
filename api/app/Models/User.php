<?php

namespace App\Models;

use App\Support\FrontendUrl;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;

#[Fillable(['name', 'email', 'password', 'role', 'account_status', 'suspended_at', 'deletion_requested_at', 'scheduled_deletion_at', 'mfa_secret', 'mfa_enabled', 'mfa_confirmed_at'])]
#[Hidden(['password', 'remember_token', 'mfa_secret'])]
class User extends Authenticatable implements MustVerifyEmail
{
    public const ROLE_CUSTOMER = 'customer';

    /** @use HasFactory<UserFactory> */
    use HasFactory, HasApiTokens, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'suspended_at' => 'datetime',
            'deletion_requested_at' => 'datetime',
            'scheduled_deletion_at' => 'datetime',
            'mfa_confirmed_at' => 'datetime',
        ];
    }

    public function assignedRole(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'role', 'key');
    }

    public function adminActivityLogs(): HasMany
    {
        return $this->hasMany(AdminActivityLog::class, 'actor_id');
    }

    public function savedRecipes(): HasMany
    {
        return $this->hasMany(SavedRecipe::class);
    }

    public function recipeHistory(): HasMany
    {
        return $this->hasMany(RecipeHistory::class);
    }

    public function recipeReviews(): HasMany
    {
        return $this->hasMany(RecipeValidationReview::class, 'reviewer_id');
    }

    public function sendEmailVerificationNotification(): void
    {
        $id = $this->getKey();
        $hash = sha1($this->getEmailForVerification());

        // Signed relative to the path so the API validates it whatever host the
        // customer app reaches it through; the email opens the customer frontend.
        $signedApiUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes((int) config('auth.verification.expire', 60)),
            ['id' => $id, 'hash' => $hash],
            false,
        );

        $url = FrontendUrl::verifyEmail($signedApiUrl, $id, $hash);

        Mail::raw(
            "Welcome to RasaLanka.\n\n"
            ."Please verify your email address by clicking the link below:\n"
            ."{$url}\n\n"
            ."This link will expire in 60 minutes.\n\n"
            ."If you did not create a RasaLanka account, you can safely ignore this email.\n\n"
            .'— The RasaLanka Team',
            function ($message) {
                $message->to($this->email)
                    ->subject('Verify your email address - RasaLanka');
            }
        );
    }
}
