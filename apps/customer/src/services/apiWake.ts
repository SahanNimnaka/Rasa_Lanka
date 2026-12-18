// Option B wake-up support for the SnapDeploy free container.
//
// A sleeping SnapDeploy container answers every request with HTTP 503 and a
// wake page. Only a real browser visit to the container origin wakes it, so a
// Vercel rewrite (a server-side fetch) cannot. The app therefore detects that
// 503, shows a banner, and lets the person open the container page in a new
// tab and retry the failed request once they return.
//
// The exact body and headers of the wake page are not published, and no
// SnapDeploy container exists yet to verify them. Detection therefore uses the
// documented status (503) plus a non-JSON body: the API's own errors always
// carry the JSON envelope in `error`, so a 503 without it is treated as
// "possibly asleep". A 503 HTML maintenance page would look the same; the
// banner's wording ("waking up") is the only difference. See
// docs/SNAPDEPLOY_DEPLOYMENT_GUIDE.md, section 5.

/** SnapDeploy container origin, e.g. https://name.containers.snapdeploy.app. */
export const API_WAKE_URL = (import.meta.env.VITE_API_WAKE_URL ?? '')
  .trim()
  .replace(/\/+$/, '')

/** Dispatched on window after an explicit retry succeeds. */
export const API_AWAKE_EVENT = 'rasalanka:api-awake'

export interface ApiWakeState {
  readonly sleeping: boolean
  readonly wakeUrl: string | null
  readonly canRetry: boolean
  /** Increases for each new sleep episode, so the banner starts fresh. */
  readonly incident: number
}

export type ApiRetryOutcome =
  | 'awake'
  | 'still-sleeping'
  | 'error'
  | 'busy'
  | 'nothing-to-retry'

const INITIAL_STATE: ApiWakeState = {
  sleeping: false,
  wakeUrl: API_WAKE_URL || null,
  canRetry: false,
  incident: 0,
}

let state: ApiWakeState = INITIAL_STATE

const listeners = new Set<() => void>()
let retryRequest: (() => Promise<unknown>) | null = null
let retrying = false

function emit(): void {
  for (const listener of listeners) listener()
}

export function subscribeApiWake(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getApiWakeState(): ApiWakeState {
  return state
}

/**
 * True when a response looks like the SnapDeploy wake page rather than one of
 * the API's own JSON errors.
 */
export function isApiSleepingResponse(
  status: number,
  data: unknown,
  contentType: string,
): boolean {
  if (status !== 503) return false
  if (
    data !== null &&
    typeof data === 'object' &&
    'error' in (data as Record<string, unknown>)
  ) {
    return false
  }
  return contentType.toLowerCase().includes('text/html') || typeof data === 'string'
}

function headerValue(headers: unknown, name: string): string {
  if (headers === null || typeof headers !== 'object') return ''
  const candidate = headers as {
    get?: (key: string) => unknown
    [key: string]: unknown
  }
  if (typeof candidate.get === 'function') {
    const value = candidate.get(name)
    if (value !== undefined && value !== null) return String(value)
  }
  const direct = candidate[name]
  return direct === undefined || direct === null ? '' : String(direct)
}

/** True for an axios-shaped error whose response is the wake page. */
export function isApiSleepingError(error: unknown): boolean {
  const response = (
    error as {
      response?: {
        status?: number
        data?: unknown
        headers?: unknown
      }
    } | null
  )?.response
  if (!response) return false

  return isApiSleepingResponse(
    response.status ?? 0,
    response.data,
    headerValue(response.headers, 'content-type'),
  )
}

/**
 * Records a sleeping API and the request to replay if the person chooses
 * Retry. It never retries by itself.
 */
export function reportApiSleeping(
  retry: (() => Promise<unknown>) | null = null,
): void {
  retryRequest = retry
  const wasSleeping = state.sleeping
  const canRetry = Boolean(retry)
  if (wasSleeping && state.canRetry === canRetry) return

  state = {
    ...state,
    sleeping: true,
    canRetry,
    incident: wasSleeping ? state.incident : state.incident + 1,
  }
  emit()
}

export function clearApiSleeping(): void {
  retryRequest = null
  if (!state.sleeping) return
  state = { ...state, sleeping: false, canRetry: false }
  emit()
}

/**
 * Replays the request that hit the sleeping API, once. Only the banner's Retry
 * button calls this, so there is no automatic retry loop.
 */
export async function retryApiRequest(): Promise<ApiRetryOutcome> {
  if (retrying) return 'busy'
  if (!retryRequest) return 'nothing-to-retry'

  const request = retryRequest
  retrying = true
  try {
    await request()
    clearApiSleeping()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(API_AWAKE_EVENT))
    }
    return 'awake'
  } catch (error) {
    if (isApiSleepingError(error)) return 'still-sleeping'
    clearApiSleeping()
    return 'error'
  } finally {
    retrying = false
  }
}

/** Test-only: forget a previous sleep episode between tests. */
export function resetApiWakeForTests(): void {
  state = INITIAL_STATE
  retryRequest = null
  retrying = false
}
