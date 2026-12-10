<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditController extends Controller
{
    private const DEFAULT_PER_PAGE = 25;

    private const MAX_PER_PAGE = 100;

    /**
     * Keys that must never be exposed in audit log context.
     *
     * @var array<string, bool>
     */
    private const SENSITIVE_CONTEXT_KEYS = [
        'password' => true,
        'current_password' => true,
        'mfa_secret' => true,
        'recovery_code' => true,
        'token' => true,
        'secret' => true,
    ];

    public function index(Request $request): JsonResponse
    {
        $query = AdminActivityLog::query()->with('actor:id,name,email,role');

        // Filter by action.
        if ($request->has('action') && $request->string('action') !== '') {
            $query->where('action', $request->string('action'));
        }

        // Filter by target type.
        if ($request->has('target_type') && $request->string('target_type') !== '') {
            $query->where('target_type', $request->string('target_type'));
        }

        // Filter by actor.
        if ($request->has('actor_id') && $request->integer('actor_id') > 0) {
            $query->where('actor_id', $request->integer('actor_id'));
        }

        // Date range filter.
        if ($request->has('from') && $request->string('from') !== '') {
            $query->where('created_at', '>=', $request->string('from'));
        }
        if ($request->has('to') && $request->string('to') !== '') {
            $query->where('created_at', '<=', $request->string('to'));
        }

        $query->orderBy('created_at', 'desc');

        $perPage = min((int) $request->input('per_page', self::DEFAULT_PER_PAGE), self::MAX_PER_PAGE);
        $logs = $query->paginate($perPage);

        // Strip sensitive keys from context before sending to client.
        $logs->getCollection()->transform(function ($log) {
            $context = (array) ($log->context ?? []);
            $sanitized = [];
            foreach ($context as $k => $v) {
                if (! isset(self::SENSITIVE_CONTEXT_KEYS[$k])) {
                    $sanitized[$k] = $v;
                }
            }
            $log->context = $sanitized;

            return $log;
        });

        return response()->json([
            'success' => true,
            'data' => $logs->items(),
            'meta' => [
                'api_version' => 'v1',
                'pagination' => [
                    'current_page' => $logs->currentPage(),
                    'last_page' => $logs->lastPage(),
                    'per_page' => $logs->perPage(),
                    'total' => $logs->total(),
                ],
            ],
        ]);
    }
}
