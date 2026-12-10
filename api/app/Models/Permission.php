<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['key', 'description'])]
class Permission extends Model
{
    /**
     * Step 3 catalog permission keys. No role is granted these keys by any
     * migration or seeder: grants require an owner-approved permission matrix.
     */
    public const RECIPES_MANAGE = 'recipes.manage';

    public const INGREDIENTS_MANAGE = 'ingredients.manage';

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'role_permissions')
            ->withPivot('created_at');
    }
}
