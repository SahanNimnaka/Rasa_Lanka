<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;

#[Fillable(['name', 'email', 'password', 'role', 'account_status', 'email_verified_at', 'suspended_at', 'deletion_requested_at', 'scheduled_deletion_at', 'mfa_secret', 'mfa_enabled', 'mfa_confirmed_at'])]
#[Hidden(['password', 'remember_token', 'mfa_secret'])]
class User extends Authenticatable implements MustVerifyEmail
{
    public const ROLE_CUSTOMER = 'customer';

    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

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

    public function recipeReviews(): HasMany
    {
        return $this->hasMany(RecipeValidationReview::class, 'reviewer_id');
    }

    public function sendEmailVerificationNotification(): void
    {
        $url = URL::to('/api/v1/auth/verify-email/'.$this->id.'/'.sha1($this->getEmailForVerification()));

        Mail::raw(
            "Verify your email address by clicking the following link: {$url}",
            function ($message) {
                $message->to($this->email)
                    ->subject('Verify your email address - RasaLanka');
            }
        );
    }

    public function sendPasswordResetNotification($token): void
    {
        $url = URL::to('/api/v1/auth/password/reset?token='.urlencode($token).'&email='.urlencode($this->email));

        Mail::raw(
            "Reset your password by clicking: {$url}\n\nToken: {$token}",
            function ($message) {
                $message->to($this->email)
                    ->subject('Reset your password - RasaLanka');
            }
        );
    }

    public function markEmailAsVerified(): void
    {
        $this->forceFill(['email_verified_at' => now()])->save();
    }
}
