<?php

namespace App\Policies;

use App\Models\Recipe;
use App\Models\RecipeMedia;
use App\Models\User;

class RecipePolicy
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

    public function view(?User $user, Recipe $recipe): bool
    {
        // Same rule as Recipe::scopePublished(): a published row with archived_at set is not public.
        if ($recipe->publication_status === 'published' && $recipe->archived_at === null) {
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

    public function publish(User $user, Recipe $recipe): bool
    {
        return $this->hasPermission($user, 'recipes.publish');
    }

    public function unpublish(User $user, Recipe $recipe): bool
    {
        return $this->hasPermission($user, 'recipes.publish');
    }

    public function restore(User $user, Recipe $recipe): bool
    {
        return $this->hasPermission($user, 'recipes.archive');
    }

    public function viewMedia(User $user, Recipe $recipe): bool
    {
        return $this->hasPermission($user, 'media.view');
    }

    public function uploadMedia(User $user, Recipe $recipe): bool
    {
        return $this->hasPermission($user, 'media.upload');
    }

    public function updateMedia(User $user, RecipeMedia $media): bool
    {
        return $this->hasPermission($user, 'media.upload');
    }

    public function deleteMedia(User $user, RecipeMedia $media): bool
    {
        return $this->hasPermission($user, 'media.delete');
    }

    public function publishMedia(User $user, RecipeMedia $media): bool
    {
        return $this->hasPermission($user, 'media.publish');
    }

    private function hasPermission(User $user, string $permission): bool
    {
        return $user !== null
            && $user->assignedRole !== null
            && $user->assignedRole->permissions()->where('key', $permission)->exists();
    }
}
