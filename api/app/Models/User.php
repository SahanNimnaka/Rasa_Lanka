<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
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

    /**
     * Deny-by-default permission check: the account must be active, its role
     * must be an admin role, and that role must hold an explicit grant in
     * role_permissions. Customers never pass this check.
     */
    public function hasPermission(string $permission): bool
    {
        $status = $this->account_status
            ?? static::query()->whereKey($this->getKey())->value('account_status');

        if ($status !== 'active' || ! is_string($this->role) || $this->role === self::ROLE_CUSTOMER) {
            return false;
        }

        return Permission::query()
            ->where('key', $permission)
            ->whereHas('roles', fn ($query) => $query
                ->where('roles.key', $this->role)
                ->where('roles.is_admin', true))
            ->exists();
    }
}
