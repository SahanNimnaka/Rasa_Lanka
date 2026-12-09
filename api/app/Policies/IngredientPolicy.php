<?php

namespace App\Policies;

use App\Models\Ingredient;
use App\Models\User;

class IngredientPolicy
{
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
        return (bool) ($user->assignedRole?->is_admin);
    }

    public function update(User $user, Ingredient $ingredient): bool
    {
        return (bool) ($user->assignedRole?->is_admin);
    }

    public function delete(User $user, Ingredient $ingredient): bool
    {
        return false;
    }
}
