# RasaLanka 2.0 — Step 5 Admin Dashboard and Customer Management Report

Status: Complete. Step 5 implements admin dashboard statistics and full customer management backend and frontend.

## Executive summary

Step 5 delivers functional admin dashboard and customer management capabilities built on the Step 4 authentication and RBAC foundation. The admin frontend is a separate React application sharing the same Laravel API via Sanctum cookie-based authentication. Backend API endpoints enforce RBAC permissions, and frontend UI reflects role-based access.

## Features implemented

### Dashboard (Part 1 & Part 4)

**Backend:**
- `GET /api/v1/admin/dashboard/stats` — returns operational statistics:
  - Total registered customers, active customers, suspended customers
  - Total recipes, published recipes, draft/unpublished recipes
  - Total ingredients
- Requires `dashboard.view` permission (available to super_admin, content_admin, support_admin)
- All statistics computed from live database records — no hardcoded or mock data

**Frontend:**
- Dashboard page with summary statistic cards
- Grid layout with 8 stat cards covering customers, recipes, and ingredients
- Loading and error states
- Professional admin layout with sidebar navigation
- Responsive design for desktop and tablet

### Customer Management Backend (Part 2)

**Endpoints:**
- `GET /api/v1/admin/customers` — list, search, filter by account status, paginate
- `GET /api/v1/admin/customers/{customer}` — view individual customer details
- `POST /api/v1/admin/customers/{customer}/suspend` — suspend a customer account
- `POST /api/v1/admin/customers/{customer}/reactivate` — reactivate a suspended customer account

**RBAC:**
- `customers.view` — super_admin, support_admin
- `customers.suspend` — super_admin only
- `content_admin` has no customer management access
- `customer` has no admin access

**Account lifecycle:**
- Suspension sets `account_status = 'suspended'` and `suspended_at` timestamp
- Reactivation restores `account_status = 'active'` and clears `suspended_at`
- Customer records are never permanently deleted
- Suspended customers are blocked from protected customer routes via `customer.suspension` middleware

**Audit logging:**
- `customer.suspend` — actor, target, previous/new status
- `customer.reactivate` — actor, target, previous/new status

**Security:**
- No passwords, MFA secrets, or sensitive fields exposed in responses
- Laravel Form Requests for validation
- API Resources for stable JSON representation
- Deny-by-default authorization

### Customer Management Frontend (Part 3)

**Screens:**
- Customer listing — table with name, email, registration date, account status
- Search field and status filters
- Pagination support
- Loading, empty, and error states
- Customer details — profile info, account status, registration information, recent activity
- Suspend/reactivate actions with confirmation dialogs
- Success/failure feedback and data refresh after actions

### API Integration (Part 5)

- Reuses existing API client patterns (axios with Sanctum cookies, CSRF bootstrap)
- Handles 401/403 responses
- No hardcoded mock data — all data from live API
- Shared types between frontend and backend

### Authorization and Account Lifecycle (Part 6)

- `super_admin`: dashboard + all customer management actions
- `support_admin`: dashboard + customer viewing only
- `content_admin`: dashboard only, no customer management
- `customer`: no admin access
- Frontend visibility aligns with backend authorization

### Testing (Part 7)

**Backend tests (18 new tests):**
- `test_dashboard_stats_returns_all_statistics`
- `test_dashboard_stats_requires_dashboard_view_permission`
- `test_dashboard_stats_requires_mfa_verified`
- `test_customer_listing_returns_paginated_customers`
- `test_customer_listing_requires_customers_view_permission`
- `test_customer_search_filters_by_name_and_email`
- `test_customer_filter_by_account_status`
- `test_customer_details_returns_safe_fields_only`
- `test_customer_details_404_for_non_customer`
- `test_super_admin_can_suspend_customer`
- `test_support_admin_cannot_suspend_customer`
- `test_customer_cannot_suspend_customer`
- `test_suspend_already_suspended_customer_returns_422`
- `test_super_admin_can_reactivate_customer`
- `test_support_admin_cannot_reactivate_customer`
- `test_reactivate_active_customer_returns_422`
- `test_suspended_customer_cannot_access_protected_routes`
- `test_active_customer_can_access_protected_routes`

**Test results:** 116 tests, 444 assertions — ALL PASS

## Files created

### Backend (Laravel API)
- `api/app/Http/Controllers/Api/V1/Admin/DashboardController.php` — dashboard statistics endpoint
- `api/app/Http/Controllers/Api/V1/Admin/CustomerController.php` — customer management endpoints
- `api/app/Http/Requests/Admin/Customer/ListCustomersRequest.php` — validation for customer listing
- `api/app/Http/Resources/Customer/CustomerResource.php` — customer API resource
- `api/app/Http/Middleware/CheckCustomerSuspension.php` — blocks suspended customers from protected routes
- `api/tests/Feature/AdminSecurityTest.php` — extended with 18 Step 5 tests

### Frontend (React Admin App)
- `apps/admin/package.json` — React 19, TypeScript, Vite 8, Tailwind CSS 4
- `apps/admin/vite.config.ts` — Vite configuration
- `apps/admin/tsconfig.json` — TypeScript configuration
- `apps/admin/index.html` — HTML entry point
- `apps/admin/src/main.tsx` — React entry point
- `apps/admin/src/App.tsx` — Application with routing
- `apps/admin/src/index.css` — Tailwind CSS with design tokens
- `apps/admin/src/utils/cn.ts` — CSS class utility
- `apps/admin/src/lib/queryClient.ts` — React Query client
- `apps/admin/src/services/api.ts` — Axios API client with CSRF/Sanctum
- `apps/admin/src/services/index.ts` — API service layer (auth, dashboard, customer)
- `apps/admin/src/types/api.ts` — API response types
- `apps/admin/src/types/auth.ts` — Authentication types
- `apps/admin/src/types/admin.ts` — Dashboard and customer types
- `apps/admin/src/context/AuthProvider.tsx` — Authentication context
- `apps/admin/src/components/ui/Button.tsx` — Button component
- `apps/admin/src/components/ui/Card.tsx` — Card component
- `apps/admin/src/components/ui/Input.tsx` — Input component
- `apps/admin/src/components/ui/LoadingIndicator.tsx` — Loading indicator
- `apps/admin/src/components/ui/ConfirmDialog.tsx` — Confirmation dialog
- `apps/admin/src/components/StatsCard.tsx` — Statistics card
- `apps/admin/src/components/layout/Sidebar.tsx` — Sidebar navigation
- `apps/admin/src/components/layout/AdminLayout.tsx` — Admin layout wrapper
- `apps/admin/src/pages/LoginPage.tsx` — Admin login page
- `apps/admin/src/pages/DashboardPage.tsx` — Dashboard with stats cards
- `apps/admin/src/pages/CustomerListingPage.tsx` — Customer listing with search/filter
- `apps/admin/src/pages/CustomerDetailsPage.tsx` — Customer details with actions

### Files modified
- `api/app/Models/User.php` — added account lifecycle fields to `$fillable`
- `api/app/Providers/AppServiceProvider.php` — registered `customer.suspension` middleware alias
- `api/routes/api.php` — added dashboard stats, customer management, and suspension middleware routes
- `docs/api/API_DESIGN.md` — added Step 5 documentation

## Database changes

No new migrations required. Uses existing `users.account_status`, `users.suspended_at` fields from Step 2 migration.

## Permission behavior

| Permission | super_admin | content_admin | support_admin | customer |
|---|---|---|---|---|
| dashboard.view | yes | yes | yes | no |
| customers.view | yes | no | yes | no |
| customers.suspend | yes | no | no | no |

## Test results

PHPUnit: **116 tests, 444 assertions, ALL PASS**
- 98 existing tests (from Step 4) continue passing
- 18 new Step 5 tests

Frontend: TypeScript check passes, Vite build succeeds

## Known limitations

- No chart library integrated — stats displayed as cards only
- No customer details pagination for recent activity
- No bulk customer operations
- No customer export functionality
- Admin app is separate from customer app (by design)
- PWA not configured for admin app

## Confirmation

- Step 6 not started
- No recipe workbook data imported
- No AI model training or integration
- M1 customer authentication preserved unchanged
- Step 4 security implementation preserved unchanged
- No `.env`, credentials, or secrets committed
- Pushed to `origin/main`
