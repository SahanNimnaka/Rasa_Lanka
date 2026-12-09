export interface DashboardStats {
  total_customers: number
  active_customers: number
  suspended_customers: number
  total_recipes: number
  published_recipes: number
  draft_recipes: number
  total_ingredients: number
}

export interface Customer {
  id: number
  name: string
  email: string
  role: string
  account_status: string
  suspended_at: string | null
  email_verified_at: string | null
  created_at: string
  updated_at: string
  recent_activity?: Array<{
    action: string
    target_type: string
    target_id: string
    created_at: string | null
    context: Record<string, unknown>
  }>
}

export interface CustomerFilters {
  search?: string
  account_status?: 'active' | 'suspended' | 'pending_deletion'
  page?: number
  per_page?: number
}
