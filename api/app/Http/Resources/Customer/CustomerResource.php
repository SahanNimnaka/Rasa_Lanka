<?php

namespace App\Http\Resources\Customer;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var User $this */
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'account_status' => $this->account_status,
            'suspended_at' => $this->suspended_at?->toISOString(),
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'recent_activity' => $this->when($this->relationLoaded('adminActivityLogs'), function () {
                return $this->adminActivityLogs->map(function ($log) {
                    return [
                        'action' => $log->action,
                        'target_type' => $log->target_type,
                        'target_id' => $log->target_id,
                        'created_at' => $log->created_at?->toISOString(),
                        'context' => $log->context,
                    ];
                });
            }),
        ];
    }
}
