import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, type AxiosResponse } from 'axios'
import { toApiError } from './api'
import {
  API_AWAKE_EVENT,
  clearApiSleeping,
  getApiWakeState,
  isApiSleepingError,
  isApiSleepingResponse,
  reportApiSleeping,
  resetApiWakeForTests,
  retryApiRequest,
  subscribeApiWake,
} from './apiWake'

function axiosError(
  status: number,
  data: unknown,
  contentType: string,
): AxiosError {
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    statusText: 'Service Unavailable',
    data,
    headers: { 'content-type': contentType },
  } as AxiosResponse)
}

beforeEach(() => {
  resetApiWakeForTests()
})

describe('sleeping-API detection', () => {
  it('treats a 503 with an HTML body as the SnapDeploy wake page', () => {
    expect(isApiSleepingResponse(503, '<!doctype html><h1>Waking up</h1>', 'text/html; charset=utf-8')).toBe(true)
    expect(isApiSleepingError(axiosError(503, '<html>Waking up</html>', 'text/html'))).toBe(true)
  })

  it('treats an empty 503 body as the wake page too', () => {
    expect(isApiSleepingResponse(503, '', '')).toBe(true)
  })

  it('never treats the API JSON error envelope as sleeping', () => {
    const envelope = { success: false, error: { code: 'service_unavailable', message: 'Down' } }
    expect(isApiSleepingResponse(503, envelope, 'application/json')).toBe(false)
    expect(isApiSleepingError(axiosError(503, envelope, 'application/json'))).toBe(false)
  })

  it('ignores other statuses and other JSON bodies', () => {
    expect(isApiSleepingResponse(500, '<html>Oops</html>', 'text/html')).toBe(false)
    expect(isApiSleepingResponse(503, { message: 'maintenance' }, 'application/json')).toBe(false)
    expect(isApiSleepingError(new Error('no response'))).toBe(false)
  })

  it('turns the wake page into an API_SLEEPING error, not a network error', () => {
    const error = toApiError(axiosError(503, '<html>Waking up</html>', 'text/html'))
    expect(error.status).toBe(503)
    expect(error.code).toBe('API_SLEEPING')
  })
})

describe('wake state and explicit retry', () => {
  it('reports a sleeping API without calling the request', async () => {
    const request = vi.fn().mockResolvedValue('ok')
    reportApiSleeping(request)

    expect(getApiWakeState().sleeping).toBe(true)
    expect(getApiWakeState().canRetry).toBe(true)
    await Promise.resolve()
    expect(request).not.toHaveBeenCalled()
  })

  it('notifies subscribers and starts a new incident per sleep episode', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeApiWake(listener)

    reportApiSleeping(null)
    const first = getApiWakeState().incident
    clearApiSleeping()
    reportApiSleeping(null)
    const second = getApiWakeState().incident

    expect(listener).toHaveBeenCalled()
    expect(second).toBe(first + 1)
    unsubscribe()
  })

  it('replays the request once on request, clears the banner and announces it', async () => {
    const request = vi.fn().mockResolvedValue('ok')
    const awake = vi.fn()
    window.addEventListener(API_AWAKE_EVENT, awake)
    reportApiSleeping(request)

    await expect(retryApiRequest()).resolves.toBe('awake')

    expect(request).toHaveBeenCalledTimes(1)
    expect(getApiWakeState().sleeping).toBe(false)
    expect(getApiWakeState().canRetry).toBe(false)
    expect(awake).toHaveBeenCalledTimes(1)
    window.removeEventListener(API_AWAKE_EVENT, awake)
  })

  it('stays in the sleeping state when the retry meets the wake page again', async () => {
    const request = vi
      .fn()
      .mockRejectedValue(axiosError(503, '<html>still waking</html>', 'text/html'))
    reportApiSleeping(request)

    await expect(retryApiRequest()).resolves.toBe('still-sleeping')
    expect(getApiWakeState().sleeping).toBe(true)
    expect(request).toHaveBeenCalledTimes(1)

    // A second, explicit Retry is still possible; nothing retries on a timer.
    await expect(retryApiRequest()).resolves.toBe('still-sleeping')
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('clears the banner when the retry fails for a different reason', async () => {
    const request = vi.fn().mockRejectedValue(new Error('validation failed'))
    reportApiSleeping(request)

    await expect(retryApiRequest()).resolves.toBe('error')
    expect(getApiWakeState().sleeping).toBe(false)
  })

  it('does nothing when there is no failed request to replay', async () => {
    expect(await retryApiRequest()).toBe('nothing-to-retry')
    expect(getApiWakeState().sleeping).toBe(false)
  })
})
