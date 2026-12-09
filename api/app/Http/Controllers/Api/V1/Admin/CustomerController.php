<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Customer\ListCustomersRequest;
use App\Http\Resources\Customer\CustomerResource;
use App\Models\AdminActivityLog;
use App\Models\User;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(ListCustomersRequest $request)
    {
        $query = User::query()
            ->where('role', 'customer')
            ->with(['assignedRole']);

        if ($request->filled('search')) {
            $term = $request->string('search');
            $query->where(function ($q) use ($term) {
                $q->where('name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%");
            });
        }

        if ($request->filled('account_status')) {
            $query->where('account_status', $request->string('account_status'));
        }

        $customers = $query->orderBy('created_at', 'desc')->paginate(
            min((int) $request->input('per_page', 15), 100)
        );

        return CustomerResource::collection($customers);
    }

    public function show(User $customer)
    {
        if ($customer->role !== 'customer') {
            abort(404, 'Customer not found.');
        }

        $customer->load(['adminActivityLogs' => function ($query) {
            $query->orderBy('created_at', 'desc')->limit(10);
        }]);

        return new CustomerResource($customer);
    }

    public function suspend(Request $request, User $customer)
    {
        if ($customer->role !== 'customer') {
            abort(404, 'Customer not found.');
        }

        if ($customer->account_status === 'suspended') {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'validation_failed', 'message' => 'Customer is already suspended.'],
                'meta' => ['api_version' => 'v1'],
            ], 422);
        }

        $customer->update([
            'account_status' => 'suspended',
            'suspended_at' => now(),
        ]);

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'customer.suspend',
            'target_type' => 'user',
            'target_id' => (string) $customer->id,
            'context' => [
                'email' => $customer->email,
                'previous_status' => 'active',
                'new_status' => 'suspended',
            ],
        ]);

        return response()->json([
            'success' => true,
            'data' => new CustomerResource($customer->fresh()),
            'meta' => ['api_version' => 'v1'],
        ]);
    }

    public function reactivate(Request $request, User $customer)
    {
        if ($customer->role !== 'customer') {
            abort(404, 'Customer not found.');
        }

        if ($customer->account_status !== 'suspended') {
            return response()->json([
                'success' => false,
                'error' => ['code' => 'validation_failed', 'message' => 'Customer is not suspended.'],
                'meta' => ['api_version' => 'v1'],
            ], 422);
        }

        $customer->update([
            'account_status' => 'active',
            'suspended_at' => null,
        ]);

        AdminActivityLog::create([
            'actor_id' => auth()->id(),
            'action' => 'customer.reactivate',
            'target_type' => 'user',
            'target_id' => (string) $customer->id,
            'context' => [
                'email' => $customer->email,
                'previous_status' => 'suspended',
                'new_status' => 'active',
            ],
        ]);

        return response()->json([
            'success' => true,
            'data' => new CustomerResource($customer->fresh()),
            'meta' => ['api_version' => 'v1'],
        ]);
    }
}
