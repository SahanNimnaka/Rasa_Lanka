<?php

namespace App\Policies;

use App\Models\Ingredient;
use App\Models\User;

class IngredientPolicy
{
    /**
     * The super admin owns the system and may do everything.
     */
    public function before(?User $user, string $ability): ?bool
    {
        return $user?->role === 'super_admin' ? true : null;
    }

    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, Ingredient $ingredient): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return $this->hasPermission($user, 'ingredients.create');
    }

    public function update(User $user, Ingredient $ingredient): bool
    {
        return $this->hasPermission($user, 'ingredients.update');
    }

    public function delete(User $user, Ingredient $ingredient): bool
    {
        return $this->hasPermission($user, 'ingredients.delete');
    }

    private function hasPermission(User $user, string $permission): bool
    {
        return $user !== null
            && $user->assignedRole !== null
            && $user->assignedRole->permissions()->where('key', $permission)->exists();
    }
}
