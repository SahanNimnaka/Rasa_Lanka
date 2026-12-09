import { AxiosError, type AxiosResponse } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { testUser } from '../test/authFixtures'
import { apiClient, csrfClient, toApiError } from './api'
import { authService } from './authService'

function envelope<T>(data: T, status = 200): AxiosResponse {
  return {
    data: { success: true, data, meta: { api_version: 'v1' } },
    status,
    statusText: status === 201 ? 'Created' : 'OK',
    headers: {},
    config: {} as never,
  }
}

function requestError(status?: number): AxiosError {
  return new AxiosError(
    status ? 'Request failed' : 'Network Error',
    status ? 'ERR_BAD_RESPONSE' : 'ERR_NETWORK',
    undefined,
    undefined,
    status
      ? {
          data: {
            success: false,
            error: {
              code: status === 401 ? 'unauthenticated' : 'csrf_token_mismatch',
              message: 'Request failed',
            },
            meta: { api_version: 'v1' },
            request_id: 'request-id',
          },
          status,
          statusText: '',
          headers: {},
          config: {} as never,
        }
      : undefined,
  )
}

describe('authService API contract', () => {
  it('uses cookie-based versioned API calls without bearer authorization', () => {
    expect(apiClient.defaults.baseURL).toBe('http://localhost:8000/api/v1')
    expect(apiClient.defaults.withCredentials).toBe(true)
    expect(apiClient.defaults.withXSRFToken).toBe(true)
    expect(csrfClient.defaults.baseURL).toBe('http://localhost:8000')
    expect(csrfClient.defaults.withCredentials).toBe(true)
    expect(apiClient.defaults.headers.Authorization).toBeUndefined()
  })

  it('bootstraps CSRF and posts login credentials', async () => {
    const csrfSpy = vi
      .spyOn(csrfClient, 'get')
      .mockResolvedValueOnce(envelope(null, 204) as never)
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValueOnce(envelope(testUser) as never)

    await expect(
      authService.login({
        email: 'sahan@example.com',
        password: 'password123',
      }),
    ).resolves.toEqual(testUser)

    expect(csrfSpy).toHaveBeenCalledWith('/sanctum/csrf-cookie')
    expect(postSpy).toHaveBeenCalledWith('/auth/login', {
      email: 'sahan@example.com',
      password: 'password123',
    })
  })

  it('bootstraps CSRF and posts registration data', async () => {
    const csrfSpy = vi
      .spyOn(csrfClient, 'get')
      .mockResolvedValueOnce(envelope(null, 204) as never)
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValueOnce(envelope(testUser, 201) as never)

    const payload = {
      name: 'Sahan Perera',
      email: 'sahan@example.com',
      password: 'password123',
      password_confirmation: 'password123',
    }

    await expect(authService.register(payload)).resolves.toEqual(testUser)

    expect(csrfSpy).toHaveBeenCalledWith('/sanctum/csrf-cookie')
    expect(postSpy).toHaveBeenCalledWith('/auth/register', payload)
  })

  it('bootstraps CSRF before logout and reads the current user from /auth/me', async () => {
    const csrfSpy = vi
      .spyOn(csrfClient, 'get')
      .mockResolvedValue(envelope(null, 204) as never)
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValueOnce(envelope(null) as never)
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce(envelope(testUser) as never)

    await authService.logout()
    await expect(authService.getCurrentUser()).resolves.toEqual(testUser)

    expect(csrfSpy).toHaveBeenCalledWith('/sanctum/csrf-cookie')
    expect(postSpy).toHaveBeenCalledWith('/auth/logout')
    expect(getSpy).toHaveBeenCalledWith('/auth/me')
  })

  it('treats a 401 logout response as an already-ended session', async () => {
    const csrfSpy = vi
      .spyOn(csrfClient, 'get')
      .mockResolvedValueOnce(envelope(null, 204) as never)
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(requestError(401))

    await expect(authService.logout()).resolves.toBeUndefined()

    expect(csrfSpy).toHaveBeenCalledTimes(1)
    expect(postSpy).toHaveBeenCalledTimes(1)
  })

  it('retries logout once with a fresh CSRF bootstrap after a 419', async () => {
    const csrfSpy = vi
      .spyOn(csrfClient, 'get')
      .mockResolvedValue(envelope(null, 204) as never)
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(requestError(419))
      .mockResolvedValueOnce(envelope(null) as never)

    await expect(authService.logout()).resolves.toBeUndefined()

    expect(csrfSpy).toHaveBeenCalledTimes(2)
    expect(csrfSpy).toHaveBeenNthCalledWith(1, '/sanctum/csrf-cookie')
    expect(csrfSpy).toHaveBeenNthCalledWith(2, '/sanctum/csrf-cookie')
    expect(postSpy).toHaveBeenCalledTimes(2)
  })

  it('rejects a network logout failure without claiming the session ended', async () => {
    const csrfSpy = vi
      .spyOn(csrfClient, 'get')
      .mockResolvedValueOnce(envelope(null, 204) as never)
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(requestError())

    await expect(authService.logout()).rejects.toBeInstanceOf(AxiosError)

    expect(csrfSpy).toHaveBeenCalledTimes(1)
    expect(postSpy).toHaveBeenCalledTimes(1)
  })

  it('rejects a 419 retry when logout still fails', async () => {
    vi.spyOn(csrfClient, 'get').mockResolvedValue(
      envelope(null, 204) as never,
    )
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(requestError(419))
      .mockRejectedValueOnce(requestError(500))

    await expect(authService.logout()).rejects.toBeInstanceOf(AxiosError)

    expect(postSpy).toHaveBeenCalledTimes(2)
  })

  it('maps the API error envelope to a typed ApiError', () => {
    const error = new AxiosError(
      'Request failed',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        data: {
          success: false,
          error: {
            code: 'validation_failed',
            message: 'The email has already been taken.',
            details: { email: ['The email has already been taken.'] },
          },
          meta: { api_version: 'v1' },
          request_id: 'request-id',
        },
        status: 422,
        statusText: 'Unprocessable Entity',
        headers: {},
        config: {} as never,
      },
    )

    expect(toApiError(error)).toMatchObject({
      status: 422,
      code: 'validation_failed',
      message: 'The email has already been taken.',
      details: { email: ['The email has already been taken.'] },
    })
  })
})
