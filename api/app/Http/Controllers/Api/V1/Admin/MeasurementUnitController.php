<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\MeasurementUnitResource;
use App\Http\Responses\ApiResponse;
use App\Models\MeasurementUnit;
use Illuminate\Http\JsonResponse;

/**
 * Read-only list of measurement units available for parsed quantities.
 * No unit catalog is approved yet, so units cannot be created via the API.
 */
class MeasurementUnitController extends Controller
{
    public function index(): JsonResponse
    {
        $units = MeasurementUnit::query()->orderBy('code')->get();

        return ApiResponse::collection(MeasurementUnitResource::collection($units)->resolve());
    }
}
