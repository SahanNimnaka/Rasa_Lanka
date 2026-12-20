import { apiClient, bootstrapCsrf } from './api'
import type { ApiPagination } from '../types/api'
import type {
  ActivityEntry,
  ActivityFilters,
  CategoryInput,
  IngredientInput,
  ManagedCategory,
  ManagedIngredient,
  ManagedRole,
  ManagedUser,
  NutritionInput,
  NutritionSubject,
  NutritionType,
  Paginated,
  PermissionInfo,
  ReportData,
  RoleInput,
  SettingDefinition,
  SettingsResult,
  UserFilters,
  UserInput,
} from '../types/management'

interface Envelope<T> {
  data: T
}

interface ResourcePage<T> {
  data: T[]
  meta: { pagination?: ApiPagination } & Partial<ApiPagination>
}

/** Laravel resource collections put paging under meta.pagination (or meta). */
function toPage<T>(body: ResourcePage<T>): Paginated<T> {
  const meta = body.meta ?? {}
  const pagination = meta.pagination ?? {
    current_page: meta.current_page ?? 1,
    per_page: meta.per_page ?? body.data.length,
    total: meta.total ?? body.data.length,
    last_page: meta.last_page ?? 1,
    from: meta.from ?? null,
    to: meta.to ?? null,
  }
  return { data: body.data, pagination }
}

async function write<T>(
  method: 'post' | 'put' | 'patch' | 'delete',
  url: string,
  body?: unknown,
): Promise<T> {
  await bootstrapCsrf()
  const response =
    method === 'delete'
      ? await apiClient.delete<Envelope<T>>(url)
      : await apiClient[method]<Envelope<T>>(url, body)
  return response.data?.data
}

/** Uploads a photo (multipart) and returns the new public address. */
async function uploadImage(url: string, file: File): Promise<string> {
  await bootstrapCsrf()
  const body = new FormData()
  body.append('image', file)
  const response = await apiClient.post<Envelope<{ image_url: string }>>(url, body, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data.data.image_url
}

export const catalogImageService = {
  uploadIngredient: (id: number, file: File) =>
    uploadImage(`/admin/ingredients/${id}/image`, file),
  removeIngredient: (id: number) =>
    write<void>('delete', `/admin/ingredients/${id}/image`),
  uploadCategory: (id: number, file: File) =>
    uploadImage(`/admin/categories/${id}/image`, file),
  removeCategory: (id: number) =>
    write<void>('delete', `/admin/categories/${id}/image`),
}

export const userService = {
  async list(filters: UserFilters = {}): Promise<Paginated<ManagedUser>> {
    const response = await apiClient.get<ResourcePage<ManagedUser>>(
      '/admin/users',
      { params: filters },
    )
    return toPage(response.data)
  },
  async get(id: number): Promise<ManagedUser> {
    const response = await apiClient.get<Envelope<ManagedUser>>(
      `/admin/users/${id}`,
    )
    return response.data.data
  },
  create: (input: UserInput) => write<ManagedUser>('post', '/admin/users', input),
  update: (id: number, input: UserInput) =>
    write<ManagedUser>('patch', `/admin/users/${id}`, input),
  remove: (id: number) => write<void>('delete', `/admin/users/${id}`),
}

export const categoryService = {
  async list(): Promise<ManagedCategory[]> {
    const response =
      await apiClient.get<Envelope<ManagedCategory[]>>('/admin/categories')
    return response.data.data
  },
  create: (input: CategoryInput) =>
    write<ManagedCategory>('post', '/admin/categories', input),
  update: (id: number, input: CategoryInput) =>
    write<ManagedCategory>('patch', `/admin/categories/${id}`, input),
  remove: (id: number) => write<void>('delete', `/admin/categories/${id}`),
}

/** Same rule as the API's Ingredient::normalizeName(). */
export function normalizeIngredientName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

export const ingredientService = {
  async list(
    params: { search?: string; page?: number; per_page?: number } = {},
  ): Promise<Paginated<ManagedIngredient>> {
    const response = await apiClient.get<ResourcePage<ManagedIngredient>>(
      '/ingredients',
      { params },
    )
    return toPage(response.data)
  },
  create: (input: IngredientInput) =>
    write<ManagedIngredient>('post', '/ingredients', {
      ...input,
      normalized_name: normalizeIngredientName(input.canonical_name),
    }),
  update: (id: number, input: IngredientInput) =>
    write<ManagedIngredient>('patch', `/ingredients/${id}`, input),
  remove: (id: number) => write<void>('delete', `/ingredients/${id}`),
}

export const nutritionService = {
  async list(
    type: NutritionType,
    params: { search?: string; has_nutrition?: 'yes' | 'no'; page?: number; per_page?: number } = {},
  ): Promise<Paginated<NutritionSubject>> {
    const response = await apiClient.get<ResourcePage<NutritionSubject>>(
      `/admin/nutrition/${type}`,
      { params },
    )
    return toPage(response.data)
  },
  /** Adds the nutrition when there is none, otherwise replaces it. */
  save: (type: NutritionType, id: number, input: NutritionInput) =>
    write<NutritionSubject>('put', `/admin/nutrition/${type}/${id}`, input),
  remove: (type: NutritionType, id: number) =>
    write<void>('delete', `/admin/nutrition/${type}/${id}`),
}

export const roleService = {
  async list(): Promise<{ roles: ManagedRole[]; permissions: PermissionInfo[] }> {
    const response =
      await apiClient.get<
        Envelope<{ roles: ManagedRole[]; permissions: PermissionInfo[] }>
      >('/admin/roles')
    return response.data.data
  },
  create: (input: RoleInput) => write<ManagedRole>('post', '/admin/roles', input),
  update: (key: string, input: RoleInput) =>
    write<ManagedRole>('patch', `/admin/roles/${key}`, input),
  remove: (key: string) => write<void>('delete', `/admin/roles/${key}`),
}

export const activityService = {
  async list(filters: ActivityFilters = {}): Promise<Paginated<ActivityEntry>> {
    const response = await apiClient.get<ResourcePage<ActivityEntry>>(
      '/admin/activity',
      { params: filters },
    )
    return toPage(response.data)
  },
}

export const settingsService = {
  async get(): Promise<SettingsResult> {
    const response = await apiClient.get<{
      data: Record<string, string | null>
      meta: { definitions?: Record<string, SettingDefinition> }
    }>('/admin/settings')
    return {
      values: response.data.data,
      definitions: response.data.meta.definitions ?? {},
    }
  },
  update: (key: string, value: string) =>
    write<{ key: string; value: string }>('patch', `/admin/settings/${key}`, {
      value,
    }),
}

export const profileService = {
  update: (input: { name: string; email: string }) =>
    write<unknown>('patch', '/admin/me', input),
  changePassword: (input: {
    current_password: string
    password: string
    password_confirmation: string
  }) => write<unknown>('patch', '/admin/me/password', input),
}

export const reportService = {
  async get(range: { from: string; to: string }): Promise<ReportData> {
    const response = await apiClient.get<Envelope<ReportData>>('/admin/reports', { params: range })
    return response.data.data
  },
}

export interface InstructionInput {
  source_order: number
  source_text: string
  display_text?: string | null
}

export const instructionService = {
  create: (recipeId: number, input: InstructionInput) =>
    write<{ id: number }>('post', `/recipes/${recipeId}/instructions`, input),
  update: (recipeId: number, id: number, input: Partial<InstructionInput>) =>
    write<{ id: number }>('patch', `/recipes/${recipeId}/instructions/${id}`, input),
  remove: (recipeId: number, id: number) =>
    write<void>('delete', `/recipes/${recipeId}/instructions/${id}`),
}

export const recipeAdminService = {
  /** DELETE archives a live recipe; a second DELETE removes an archived one for good. */
  async deletePermanently(recipeId: number, isArchived: boolean): Promise<void> {
    if (!isArchived) await write<unknown>('delete', `/recipes/${recipeId}`)
    await write<void>('delete', `/recipes/${recipeId}`)
  },
}
