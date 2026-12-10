import type {
  ApiLinks,
  ApiListResult,
  ApiPagination,
  LaravelPaginatedResponse,
  PaginatedApiEnvelope,
} from '../../types/api'

const EMPTY_LINKS: ApiLinks = { first: null, last: null, prev: null, next: null }

function hasEnvelopePagination<T>(
  body: PaginatedApiEnvelope<T> | LaravelPaginatedResponse<T>,
): body is PaginatedApiEnvelope<T> {
  const meta = body.meta as Partial<PaginatedApiEnvelope<T>['meta']> | undefined
  return typeof meta?.pagination === 'object' && meta.pagination !== null
}

function toNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/**
 * The Laravel API returns two paginated shapes:
 * - `ApiResponse::paginated()` → `meta.pagination` (customer endpoints)
 * - `JsonResource::collection()` → pagination fields directly on `meta`
 *   (public catalogue)
 * Both are normalised into one `ApiListResult` here so screens never need to
 * know which controller produced the list.
 */
export function toListResult<T>(
  body: PaginatedApiEnvelope<T> | LaravelPaginatedResponse<T>,
): ApiListResult<T> {
  const data = Array.isArray(body?.data) ? body.data : []
  const links = body?.links ?? EMPTY_LINKS
  const source: Partial<ApiPagination> = body?.meta
    ? hasEnvelopePagination(body)
      ? body.meta.pagination
      : body.meta
    : {}

  const pagination: ApiPagination = {
    current_page: toNumber(source.current_page, 1),
    per_page: toNumber(source.per_page, data.length),
    total: toNumber(source.total, data.length),
    last_page: toNumber(source.last_page, 1),
    from: typeof source.from === 'number' ? source.from : null,
    to: typeof source.to === 'number' ? source.to : null,
  }

  return { data, links, pagination }
}

/** Unwraps `{ data: T }` resource / envelope responses. */
export function unwrapData<T>(body: { data: T }): T {
  return body.data
}
