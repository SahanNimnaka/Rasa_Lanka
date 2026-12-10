export interface ApiPagination {
  current_page: number
  per_page: number
  total: number
  last_page: number
  from: number | null
  to: number | null
}

export interface ApiLinks {
  first: string | null
  last: string | null
  prev: string | null
  next: string | null
}

export interface ApiMeta {
  api_version: string
}

export interface PaginatedApiMeta extends ApiMeta {
  pagination: ApiPagination
}

/** `ApiResponse::item()` envelope used by auth and customer endpoints. */
export interface ApiEnvelope<T> {
  success: boolean
  data: T
  meta: ApiMeta
}

/** `ApiResponse::paginated()` envelope used by saved recipes and history. */
export interface PaginatedApiEnvelope<T> {
  success: boolean
  data: T[]
  links: ApiLinks
  meta: PaginatedApiMeta
}

/**
 * Laravel's default `JsonResource::collection($paginator)` shape, returned by
 * the public catalogue (`GET /recipes`, `GET /ingredients`).
 */
export interface LaravelPaginatedResponse<T> {
  data: T[]
  links: ApiLinks
  meta: ApiPagination & {
    path?: string
    links?: unknown[]
  }
}

/** Laravel's default `JsonResource` wrapper (`GET /recipes/{id}`). */
export interface LaravelResourceResponse<T> {
  data: T
}

/** Normalised list result returned by every frontend list service. */
export interface ApiListResult<T> {
  data: T[]
  links: ApiLinks
  pagination: ApiPagination
}

export interface ApiErrorDetails {
  [field: string]: string[]
}
