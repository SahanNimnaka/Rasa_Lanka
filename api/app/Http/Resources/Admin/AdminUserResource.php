<?php

namespace App\Http\Resources\Admin;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class AdminUserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'role_label' => $this->assignedRole?->label,
            'is_admin' => (bool) $this->assignedRole?->is_admin,
            'account_status' => $this->account_status,
            'suspended_at' => $this->suspended_at?->toISOString(),
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'saved_recipes_count' => $this->whenCounted('savedRecipes'),
            'recipe_history_count' => $this->whenCounted('recipeHistory'),
            'recent_activity' => $this->when($this->relationLoaded('adminActivityLogs'), fn () => $this->adminActivityLogs->map(fn ($log) => [
                'action' => $log->action,
                'target_type' => $log->target_type,
                'target_id' => $log->target_id,
                'created_at' => $log->created_at?->toISOString(),
            ])),
        ];
    }
}
