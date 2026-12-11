<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Ingredient;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Forwards a photo to the ingredient recognition service and returns
 * suggestions mapped to catalogue ingredients. The photo is never stored:
 * it is streamed from the temporary upload to the service and discarded.
 * Suggestions are only suggestions; the customer confirms each one.
 */
class IngredientRecognitionController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'image' => [
                'required',
                'file',
                'mimes:jpg,jpeg,png,webp',
                'max:'.config('recognition.max_upload_kb'),
            ],
        ]);

        if (! config('recognition.enabled')) {
            return ApiResponse::item([
                'status' => 'unavailable',
                'reason' => 'Ingredient recognition is not enabled on this server.',
            ]);
        }

        $file = $request->file('image');
        $headers = [];
        if (filled(config('recognition.api_key'))) {
            $headers['X-Recognition-Key'] = (string) config('recognition.api_key');
        }

        try {
            $response = Http::withHeaders($headers)
                ->timeout(config('recognition.timeout'))
                ->acceptJson()
                ->attach('image', $file->getContent(), 'upload.'.$file->extension(), ['Content-Type' => $file->getMimeType()])
                ->post(config('recognition.service_url').'/v1/recognize');
        } catch (ConnectionException $e) {
            Log::warning('Ingredient recognition service unreachable', ['error' => $e->getMessage()]);

            return $this->serviceError('The ingredient recognition service is not reachable.');
        }

        if ($response->status() === 422) {
            return $this->error(422, 'unreadable_image', 'The image could not be read. Try another photo.');
        }

        if (! $response->successful() || $response->json('status') !== 'completed') {
            Log::warning('Ingredient recognition service error', ['status' => $response->status()]);

            return $this->serviceError('The ingredient recognition service could not process the image.');
        }

        $suggestions = array_merge(
            $this->mapLabels((array) $response->json('ingredients', []), false),
            $this->mapLabels((array) $response->json('uncertain', []), true),
        );

        return ApiResponse::item([
            'status' => 'completed',
            'provider' => (string) $response->json('model_version', 'unknown'),
            'suggestions' => $suggestions,
            'inference_ms' => $response->json('inference_ms'),
        ]);
    }

    /**
     * @param  array<int, mixed>  $items
     * @return array<int, array<string, mixed>>
     */
    private function mapLabels(array $items, bool $uncertain): array
    {
        $labelMap = (array) config('recognition.label_map');
        $displayNames = (array) config('recognition.display_names');
        $out = [];

        foreach ($items as $item) {
            if (! is_array($item) || ! isset($item['label']) || ! is_string($item['label'])) {
                continue;
            }
            $label = $item['label'];
            if (! array_key_exists($label, $labelMap)) {
                continue; // never surface labels the app does not know
            }

            $ingredient = $this->findIngredient((array) $labelMap[$label]);
            $confidence = isset($item['confidence']) && is_numeric($item['confidence'])
                ? round(max(0.0, min(1.0, (float) $item['confidence'])) * 100, 1)
                : null;

            $out[] = [
                'label' => $ingredient?->canonical_name ?? ($displayNames[$label] ?? $label),
                'model_label' => $label,
                'confidence' => $confidence,
                'ingredient_id' => $ingredient ? (string) $ingredient->id : null,
                'uncertain' => $uncertain,
            ];
        }

        return $out;
    }

    /**
     * @param  array<int, string>  $names
     */
    private function findIngredient(array $names): ?Ingredient
    {
        foreach ($names as $name) {
            $ingredient = Ingredient::query()
                ->where('normalized_name', Ingredient::normalizeName($name))
                ->where('status', 'active')
                ->first();
            if ($ingredient) {
                return $ingredient;
            }
        }

        return null;
    }

    private function serviceError(string $message): JsonResponse
    {
        return $this->error(503, 'recognition_unavailable', $message);
    }

    private function error(int $status, string $code, string $message): JsonResponse
    {
        return response()->json([
            'success' => false,
            'error' => ['code' => $code, 'message' => $message],
            'meta' => ['api_version' => ApiResponse::API_VERSION],
        ], $status);
    }
}
