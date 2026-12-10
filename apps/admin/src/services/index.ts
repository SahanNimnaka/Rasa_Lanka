import { apiClient, bootstrapCsrf, toApiError } from './api'
import type { AuthUser, AuthEnvelope, LoginPayload } from '../types/auth'
import type {
  DashboardStats,
  Customer,
  CustomerFilters,
  Recipe,
  RecipeFilters,
  RecipeFormInput,
  PaginatedRecipesResponse,
  RecipeResponse,
} from '../types/admin'

async function unwrap<T>(response: { data: AuthEnvelope<T> }): Promise<T> {
  return response.data.data
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthUser> {
    await bootstrapCsrf()
    return unwrap(
      await apiClient.post<AuthEnvelope<AuthUser>>('/admin/auth/login', payload),
    )
  },

  async logout(): Promise<void> {
    await bootstrapCsrf()
    try {
      await apiClient.post('/admin/auth/logout')
    } catch (error) {
      const status = toApiError(error).status
      if (status === 401) {
        return
      }
      if (status !== 419) {
        throw error
      }
      await bootstrapCsrf()
      try {
        await apiClient.post('/admin/auth/logout')
      } catch (retryError) {
        if (toApiError(retryError).status === 401) {
          return
        }
        throw retryError
      }
    }
  },

  async getCurrentUser(): Promise<AuthUser> {
    return unwrap(await apiClient.get<AuthEnvelope<AuthUser>>('/admin/me'))
  },
}

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const response = await apiClient.get<{
      success: boolean
      data: DashboardStats
      meta: { api_version: string }
    }>('/admin/dashboard/stats')
    return response.data.data
  },
}

export const customerService = {
  async list(filters: CustomerFilters = {}): Promise<{
    data: Customer[]
    links: {
      first: string | null
      last: string | null
      prev: string | null
      next: string | null
    }
    pagination: {
      current_page: number
      per_page: number
      total: number
      last_page: number
      from: number | null
      to: number | null
    }
  }> {
    const response = await apiClient.get<{
      success: boolean
      data: Customer[]
      links: {
        first: string | null
        last: string | null
        prev: string | null
        next: string | null
      }
      meta: { pagination: { current_page: number; per_page: number; total: number; last_page: number; from: number | null; to: number | null }; api_version: string }
    }>('/admin/customers', { params: filters })
    return {
      data: response.data.data,
      links: response.data.links,
      pagination: response.data.meta.pagination,
    }
  },

  async get(id: number): Promise<Customer> {
    const response = await apiClient.get<{
      success: boolean
      data: Customer
      meta: { api_version: string }
    }>(`/admin/customers/${id}`)
    return response.data.data
  },

  async suspend(id: number): Promise<Customer> {
    await bootstrapCsrf()
    const response = await apiClient.post<{
      success: boolean
      data: Customer
      meta: { api_version: string }
    }>(`/admin/customers/${id}/suspend`)
    return response.data.data
  },

  async reactivate(id: number): Promise<Customer> {
    await bootstrapCsrf()
    const response = await apiClient.post<{
      success: boolean
      data: Customer
      meta: { api_version: string }
    }>(`/admin/customers/${id}/reactivate`)
    return response.data.data
  },
}

export const recipeService = {
  async list(filters: RecipeFilters = {}): Promise<PaginatedRecipesResponse> {
    const response = await apiClient.get<{
      success: boolean
      data: Recipe[]
      links: {
        first: string | null
        last: string | null
        prev: string | null
        next: string | null
      }
      meta: { pagination: PaginatedRecipesResponse['pagination']; api_version: string }
    }>('/recipes', { params: filters })
    return {
      data: response.data.data,
      links: response.data.links,
      pagination: response.data.meta.pagination,
      meta: response.data.meta,
    }
  },

  async get(id: number): Promise<RecipeResponse> {
    const response = await apiClient.get<RecipeResponse>(`/recipes/${id}`)
    return response.data
  },

  async create(payload: RecipeFormInput): Promise<RecipeResponse> {
    await bootstrapCsrf()
    const response = await apiClient.post<RecipeResponse>('/recipes', payload)
    return response.data
  },

  async update(id: number, payload: RecipeFormInput): Promise<RecipeResponse> {
    await bootstrapCsrf()
    const response = await apiClient.put<RecipeResponse>(`/recipes/${id}`, payload)
    return response.data
  },

  async publish(id: number): Promise<RecipeResponse> {
    await bootstrapCsrf()
    const response = await apiClient.post<RecipeResponse>(`/recipes/${id}/publish`)
    return response.data
  },

  async unpublish(id: number): Promise<RecipeResponse> {
    await bootstrapCsrf()
    const response = await apiClient.post<RecipeResponse>(`/recipes/${id}/unpublish`)
    return response.data
  },

  async restore(id: number): Promise<RecipeResponse> {
    await bootstrapCsrf()
    const response = await apiClient.post<RecipeResponse>(`/recipes/${id}/restore`)
    return response.data
  },

  async archive(id: number): Promise<{ success: boolean; data: { archived: boolean }; meta: { api_version: string } }> {
    await bootstrapCsrf()
    const response = await apiClient.delete<{
      success: boolean
      data: { archived: boolean }
      meta: { api_version: string }
    }>(`/recipes/${id}`)
    return response.data
  },
}
