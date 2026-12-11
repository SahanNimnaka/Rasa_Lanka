<?php

namespace App\Policies;

use App\Models\IngredientImage;
use App\Models\User;

class IngredientImagePolicy
{
    public function viewAny(?User $user): bool
    {
        return $user !== null && $user->role === User::ROLE_CUSTOMER;
    }

    public function view(User $user, IngredientImage $image): bool
    {
        return $this->isOwner($user, $image);
    }

    public function create(User $user): bool
    {
        return $user->role === User::ROLE_CUSTOMER;
    }

    public function delete(User $user, IngredientImage $image): bool
    {
        return $this->isOwner($user, $image);
    }

    private function isOwner(User $user, IngredientImage $image): bool
    {
        return $image->user_id === $user->getKey();
    }
}
