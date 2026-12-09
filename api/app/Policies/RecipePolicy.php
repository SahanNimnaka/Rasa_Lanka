<?php

namespace App\Policies;

use App\Models\Recipe;
use App\Models\User;

class RecipePolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, Recipe $recipe): bool
    {
        if ($recipe->publication_status === 'published') {
            return true;
        }

        return $user !== null && $user->assignedRole?->is_admin === true;
    }

    public function create(User $user): bool
    {
        return $this->hasPermission($user, 'recipes.create');
    }

    public function update(User $user, Recipe $recipe): bool
    {
        return $this->hasPermission($user, 'recipes.update');
    }

    public function delete(User $user, Recipe $recipe): bool
    {
        return $this->hasPermission($user, 'recipes.archive');
    }

    private function hasPermission(User $user, string $permission): bool
    {
        return $user !== null
            && $user->assignedRole !== null
            && $user->assignedRole->permissions()->where('key', $permission)->exists();
    }
}
