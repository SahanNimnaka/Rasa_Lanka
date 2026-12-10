<?php

namespace App\Support;

use App\Models\AdminActivityLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

final class AdminActivity
{
    public static function record(Request $request, string $action, Model $target, array $context = []): void
    {
        AdminActivityLog::query()->create([
            'actor_id' => $request->user()?->getKey(),
            'action' => $action,
            'target_type' => $target->getTable(),
            'target_id' => (string) $target->getKey(),
            'request_id' => null,
            'context' => $context === [] ? null : $context,
        ]);
    }
}
