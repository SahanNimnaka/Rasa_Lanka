<?php

namespace App\Policies;

use App\Models\PantryEntry;
use App\Models\User;

class PantryEntryPolicy
{
    public function viewAny(?User $user): bool
    {
        return $user !== null && $user->role === User::ROLE_CUSTOMER;
    }

    public function view(User $user, PantryEntry $entry): bool
    {
        return $this->isOwner($user, $entry);
    }

    public function create(User $user): bool
    {
        return $user->role === User::ROLE_CUSTOMER;
    }

    public function update(User $user, PantryEntry $entry): bool
    {
        return $this->isOwner($user, $entry);
    }

    public function delete(User $user, PantryEntry $entry): bool
    {
        return $this->isOwner($user, $entry);
    }

    private function isOwner(User $user, PantryEntry $entry): bool
    {
        return $entry->user_id === $user->getKey();
    }
}
