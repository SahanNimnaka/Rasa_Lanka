import { apiClient, bootstrapCsrf, toApiError } from './api'
import type {
  AdminLoginResult,
  AuthUser,
  AuthEnvelope,
  LoginPayload,
  MfaConfirmResult,
  MfaEnrolment,
} from '../types/auth'
import type {
  AuditLogEntry,
  DashboardStats,
  Customer,
  CustomerFilters,
  Ingredient,
  MfaConfirmRequest,
  MfaEnrolRequest,
  Recipe,
  RecipeCategory,
  RecipeFilters,
  RecipeFormInput,
  PaginatedRecipesResponse,
  RecipeResponse,
  RecipeMedia,
} from '../types/admin'

async function unwrap<T>(response: { data: AuthEnvelope<T> }): Promise<T> {
  return response.data.data
}

export const authService = {
  /** Step 1: password check. The API always answers with mfa_required. */
  async login(payload: LoginPayload): Promise<AdminLoginResult> {
    await bootstrapCsrf()
    return unwrap(
      await apiClient.post<AuthEnvelope<AdminLoginResult>>(
        '/admin/auth/login',
        payload,
      ),
    )
  },

  /** Step 2: 6-digit code from the admin's authenticator app. */
  async verifyMfa(code: string): Promise<void> {
    await bootstrapCsrf()
    await apiClient.post('/admin/mfa/verify', { code })
  },

  /** First login only: create an authenticator secret. */
  async startMfaEnrolment(): Promise<MfaEnrolment> {
    await bootstrapCsrf()
    return unwrap(
      await apiClient.post<AuthEnvelope<MfaEnrolment>>('/admin/mfa/enrol'),
    )
  },

  /** First login only: confirm the secret; returns one-time recovery codes. */
  async confirmMfaEnrolment(
    code: string,
    password: string,
  ): Promise<MfaConfirmResult> {
    await bootstrapCsrf()
    return unwrap(
      await apiClient.post<AuthEnvelope<MfaConfirmResult>>(
        '/admin/mfa/confirm',
        { code, password },
      ),
    )
  },

  async recoverMfa(recoveryCode: string): Promise<void> {
    await bootstrapCsrf()
    await apiClient.post('/admin/mfa/recover', { recovery_code: recoveryCode })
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
    }>('/admin/recipes', { params: filters })
    return {
      data: response.data.data,
      links: response.data.links,
      pagination: response.data.meta.pagination,
      meta: response.data.meta,
    }
  },

  async get(id: number): Promise<RecipeResponse> {
    const response = await apiClient.get<RecipeResponse>(`/admin/recipes/${id}`)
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

export const recipeMediaService = {
  async list(recipeId: number): Promise<RecipeMedia[]> {
    const response = await apiClient.get<{
      success: boolean
      data: RecipeMedia[]
      meta: { api_version: string }
    }>(`/recipes/${recipeId}/media`)
    return response.data.data
  },

  async uploadImage(recipeId: number, file: File, payload: {
    title?: string
    description?: string
    alt_text?: string
    sort_order?: number
  }): Promise<RecipeMedia> {
    await bootstrapCsrf()
    const formData = new FormData()
    formData.append('image', file)
    formData.append('media_type', 'image')
    if (payload.title) formData.append('title', payload.title)
    if (payload.description) formData.append('description', payload.description)
    if (payload.alt_text) formData.append('alt_text', payload.alt_text)
    if (payload.sort_order !== undefined) formData.append('sort_order', String(payload.sort_order))

    const response = await apiClient.post<{
      success: boolean
      data: RecipeMedia
      meta: { api_version: string }
    }>(`/recipes/${recipeId}/media`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data.data
  },

  async addVideo(recipeId: number, payload: {
    external_url: string
    provider_reference?: string
    title?: string
    description?: string
    sort_order?: number
  }): Promise<RecipeMedia> {
    await bootstrapCsrf()
    const response = await apiClient.post<{
      success: boolean
      data: RecipeMedia
      meta: { api_version: string }
    }>(`/recipes/${recipeId}/media`, {
      media_type: 'video',
      external_url: payload.external_url,
      provider_reference: payload.provider_reference ?? null,
      title: payload.title ?? null,
      description: payload.description ?? null,
      sort_order: payload.sort_order ?? null,
    })
    return response.data.data
  },

  async update(recipeId: number, mediaId: number, payload: {
    title?: string
    description?: string
    alt_text?: string
    sort_order?: number
    status?: string
  }): Promise<RecipeMedia> {
    await bootstrapCsrf()
    const response = await apiClient.put<{
      success: boolean
      data: RecipeMedia
      meta: { api_version: string }
    }>(`/recipes/${recipeId}/media/${mediaId}`, payload)
    return response.data.data
  },

  async remove(recipeId: number, mediaId: number): Promise<void> {
    await bootstrapCsrf()
    await apiClient.delete(`/recipes/${recipeId}/media/${mediaId}`)
  },

  async publish(recipeId: number, mediaId: number): Promise<RecipeMedia> {
    await bootstrapCsrf()
    const response = await apiClient.post<{
      success: boolean
      data: RecipeMedia
      meta: { api_version: string }
    }>(`/recipes/${recipeId}/media/${mediaId}/publish`)
    return response.data.data
  },

  async reorder(recipeId: number, media: Array<{ id: number; sort_order: number }>): Promise<void> {
    await bootstrapCsrf()
    await apiClient.post(`/recipes/${recipeId}/media/reorder`, { media })
  },
}

export const settingsService = {
  async list(): Promise<Record<string, string>> {
    const response = await apiClient.get<{
      success: boolean
      data: Record<string, string>
      meta: { api_version: string }
    }>('/admin/settings')
    return response.data.data
  },

  async update(key: string, value: string): Promise<{ key: string; value: string }> {
    await bootstrapCsrf()
    const response = await apiClient.patch<{
      success: boolean
      data: { key: string; value: string }
      meta: { api_version: string }
    }>(`/admin/settings/${key}`, { value })
    return response.data.data
  },
}

export const auditService = {
  async list(filters: {
    action?: string
    target_type?: string
    actor_id?: number
    from?: string
    to?: string
    page?: number
    per_page?: number
  } = {}): Promise<{
    data: AuditLogEntry[]
    pagination: {
      current_page: number
      last_page: number
      per_page: number
      total: number
    }
  }> {
    const response = await apiClient.get<{
      success: boolean
      data: AuditLogEntry[]
      meta: {
        api_version: string
        pagination: {
          current_page: number
          last_page: number
          per_page: number
          total: number
        }
      }
    }>('/admin/activity', { params: filters })
    return {
      data: response.data.data,
      pagination: response.data.meta.pagination,
    }
  },
}

export const mfaService = {
  async enrol(payload: MfaEnrolRequest): Promise<{
    secret: string
    qr_code_url: string
  }> {
    await bootstrapCsrf()
    const response = await apiClient.post<{
      success: boolean
      data: { secret: string; qr_code_url: string }
      meta: { api_version: string }
    }>('/admin/mfa/enrol', payload)
    return response.data.data
  },

  async confirm(payload: MfaConfirmRequest): Promise<{
    enabled: boolean
    recovery_codes: string[]
  }> {
    await bootstrapCsrf()
    const response = await apiClient.post<{
      success: boolean
      data: { enabled: boolean; recovery_codes: string[] }
      meta: { api_version: string }
    }>('/admin/mfa/confirm', payload)
    return response.data.data
  },
}

export const ingredientService = {
  async list(filters: { search?: string; page?: number; per_page?: number } = {}): Promise<{
    data: Ingredient[]
    pagination: {
      current_page: number
      last_page: number
      per_page: number
      total: number
    }
  }> {
    const response = await apiClient.get<{
      success: boolean
      data: Ingredient[]
      meta: {
        api_version: string
        pagination: {
          current_page: number
          last_page: number
          per_page: number
          total: number
        }
      }
    }>('/ingredients', { params: filters })
    return {
      data: response.data.data,
      pagination: response.data.meta.pagination,
    }
  },

  async create(payload: {
    canonical_name: string
    normalized_name: string
    description?: string | null
    status?: 'active' | 'inactive'
  }): Promise<Ingredient> {
    await bootstrapCsrf()
    const response = await apiClient.post<{
      success: boolean
      data: Ingredient
      meta: { api_version: string }
    }>('/ingredients', payload)
    return response.data.data
  },

  async update(
    id: number,
    payload: {
      canonical_name?: string
      normalized_name?: string
      description?: string | null
      status?: 'active' | 'inactive'
    },
  ): Promise<Ingredient> {
    await bootstrapCsrf()
    const response = await apiClient.put<{
      success: boolean
      data: Ingredient
      meta: { api_version: string }
    }>(`/ingredients/${id}`, payload)
    return response.data.data
  },

  async delete(id: number): Promise<void> {
    await bootstrapCsrf()
    await apiClient.delete(`/ingredients/${id}`)
  },
}

export const categoryService = {
  async list(filters: { search?: string; page?: number; per_page?: number } = {}): Promise<{
    data: RecipeCategory[]
    pagination: {
      current_page: number
      last_page: number
      per_page: number
      total: number
    }
  }> {
    const response = await apiClient.get<{
      success: boolean
      data: RecipeCategory[]
      meta: {
        api_version: string
        pagination: {
          current_page: number
          last_page: number
          per_page: number
          total: number
        }
      }
    }>('/categories', { params: filters })
    return {
      data: response.data.data,
      pagination: response.data.meta.pagination,
    }
  },
}
