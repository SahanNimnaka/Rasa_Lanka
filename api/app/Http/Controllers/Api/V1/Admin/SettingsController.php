<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class SettingsController extends Controller
{
    /**
     * Explicitly approved non-sensitive settings that can be viewed/updated via API.
     * Secrets and sensitive configuration are never exposed here.
     *
     * @var array<string, array{type: string, default?: string, description: string}>
     */
    private const ALLOWED_SETTINGS = [
        'site_name' => [
            'type' => 'string',
            'default' => 'RasaLanka',
            'description' => 'Display name of the site.',
        ],
        'maintenance_mode' => [
            'type' => 'boolean',
            'default' => 'false',
            'description' => 'Whether the site is in maintenance mode.',
        ],
        'recipe_publish_default' => [
            'type' => 'enum',
            'default' => 'draft',
            'description' => 'Default publication status for newly created recipes.',
        ],
        'max_upload_size_mb' => [
            'type' => 'integer',
            'default' => '10',
            'description' => 'Maximum upload size in megabytes.',
        ],
    ];

    public function index(Request $request): JsonResponse
    {
        $defaults = array_map(fn (array $definition) => $definition['default'] ?? null, self::ALLOWED_SETTINGS);
        $settings = array_merge($defaults, Setting::allNonSensitive());

        return response()->json([
            'success' => true,
            'data' => $settings,
            'meta' => [
                'api_version' => 'v1',
                'definitions' => array_map(fn (array $definition) => [
                    'type' => $definition['type'],
                    'description' => $definition['description'],
                ], self::ALLOWED_SETTINGS),
            ],
        ]);
    }

    public function update(Request $request, string $key): JsonResponse
    {
        if (! array_key_exists($key, self::ALLOWED_SETTINGS)) {
            throw ValidationException::withMessages([
                'key' => ['Setting key is not supported.'],
            ]);
        }

        $definition = self::ALLOWED_SETTINGS[$key];

        $validated = $request->validate([
            'value' => ['required', 'string'],
        ]);

        $value = $validated['value'];

        // Type validation for known settings.
        switch ($definition['type']) {
            case 'boolean':
                if (! in_array(strtolower($value), ['true', 'false'], true)) {
                    throw ValidationException::withMessages([
                        'value' => ['Value must be a boolean (true or false).'],
                    ]);
                }
                break;
            case 'integer':
                if (! filter_var($value, FILTER_VALIDATE_INT) || (int) $value <= 0) {
                    throw ValidationException::withMessages([
                        'value' => ['Value must be a positive integer.'],
                    ]);
                }
                break;
            case 'enum':
                if ($key === 'recipe_publish_default' && ! in_array($value, ['draft', 'published'], true)) {
                    throw ValidationException::withMessages([
                        'value' => ['Value must be either "draft" or "published".'],
                    ]);
                }
                break;
        }

        $setting = Setting::query()->updateOrCreate(
            ['key' => $key],
            [
                'value' => $value,
                'is_sensitive' => false,
                'updated_by' => Auth::id(),
            ]
        );

        AdminActivityLog::create([
            'actor_id' => Auth::id(),
            'action' => 'setting.update',
            'target_type' => 'setting',
            'target_id' => $key,
            'context' => [
                'key' => $key,
                'previous_value' => $setting->wasRecentlyCreated ? null : $setting->getOriginal('value'),
                'new_value' => $value,
            ],
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'key' => $key,
                'value' => $value,
            ],
            'meta' => ['api_version' => 'v1'],
        ]);
    }
}
