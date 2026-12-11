<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StorePantryEntryRequest;
use App\Http\Requests\Customer\UpdatePantryEntryRequest;
use App\Http\Resources\Customer\PantryEntryResource;
use App\Http\Responses\ApiResponse;
use App\Models\PantryEntry;
use Illuminate\Http\JsonResponse;

/**
 * Customer pantry entries. Each entry references a canonical ingredient and
 * belongs to the authenticated customer only.
 */
class PantryController extends Controller
{
    public function index(): JsonResponse
    {
        $entries = PantryEntry::query()
            ->where('user_id', auth()->id())
            ->with('ingredient')
            ->orderByDesc('created_at')
            ->paginate(15);

        return ApiResponse::paginated(
            $entries->through(fn (PantryEntry $entry) => new PantryEntryResource($entry)),
        );
    }

    public function store(StorePantryEntryRequest $request): JsonResponse
    {
        $data = $request->validated();

        $entry = PantryEntry::query()->updateOrCreate(
            ['user_id' => auth()->id(), 'ingredient_id' => $data['ingredient_id']],
            ['quantity' => $data['quantity'], 'unit' => $data['unit']],
        );

        return ApiResponse::item(new PantryEntryResource($entry->load('ingredient')), 201);
    }

    public function update(UpdatePantryEntryRequest $request, PantryEntry $entry): JsonResponse
    {
        if ($entry->user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'forbidden', 'message' => 'Insufficient permissions.'],
                'meta' => ['api_version' => ApiResponse::API_VERSION],
            ], 403);
        }

        $entry->fill($request->validated())->save();

        return ApiResponse::item(new PantryEntryResource($entry->load('ingredient')));
    }

    public function destroy(PantryEntry $entry): JsonResponse
    {
        if ($entry->user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'forbidden', 'message' => 'Insufficient permissions.'],
                'meta' => ['api_version' => ApiResponse::API_VERSION],
            ], 403);
        }

        $entry->delete();

        return ApiResponse::item(null);
    }
}
