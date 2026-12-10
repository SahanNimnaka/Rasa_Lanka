import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { ApiError } from '../services/api'
import {
  duplicateEmailError,
  invalidCredentialsError,
  testUser,
} from './authFixtures'
import { canonicalCategoryDtos, laravelPage, paginatedEnvelope } from './queryFixtures'

interface MockState {
  authenticated: boolean
  registeredEmails: Set<string>
}

export const apiMockState: MockState = {
  authenticated: true,
  registeredEmails: new Set<string>(),
}

export function resetApiMock(): void {
  apiMockState.authenticated = true
  apiMockState.registeredEmails = new Set<string>()
}

function makeResponse<T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200,
): AxiosResponse<T> {
  return {
    config,
    data,
    headers: {},
    status,
    statusText: status === 201 ? 'Created' : 'OK',
  }
}

function errorFromApiError(
  config: InternalAxiosRequestConfig,
  error: ApiError,
): never {
  const response: AxiosResponse = {
    config,
    data: {
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
      meta: { api_version: 'v1' },
    },
    headers: {},
    status: error.status,
    statusText: error.status === 401 ? 'Unauthorized' : 'Unprocessable Entity',
  }

  throw new AxiosError(
    error.message,
    'ERR_BAD_REQUEST',
    config,
    undefined,
    response,
  )
}

function readPayload(
  config: InternalAxiosRequestConfig,
): Record<string, unknown> {
  if (typeof config.data !== 'string') {
    return {}
  }

  try {
    return JSON.parse(config.data) as Record<string, unknown>
  } catch {
    return {}
  }
}

const AUTH_ONLY_PREFIXES = ['/saved-recipes', '/recipe-history']

/**
 * Default in-memory backend for tests. Mirrors the real response shapes;
 * individual tests override `apiClient.defaults.adapter` for specific data.
 */
export const mockApiAdapter: AxiosAdapter = async (config) => {
  const method = config.method?.toLowerCase() ?? 'get'
  const url = config.url ?? ''
  const payload = readPayload(config)

  if (method === 'get' && url === '/auth/me') {
    if (!apiMockState.authenticated) {
      return errorFromApiError(
        config,
        new ApiError('Unauthenticated.', 401, 'unauthenticated'),
      )
    }

    return makeResponse(config, {
      success: true,
      data: testUser,
      meta: { api_version: 'v1' },
    })
  }

  if (method === 'post' && url === '/auth/login') {
    if (
      payload.email !== 'sahan@example.com' ||
      payload.password !== 'password123'
    ) {
      return errorFromApiError(config, invalidCredentialsError())
    }

    apiMockState.authenticated = true
    return makeResponse(config, {
      success: true,
      data: testUser,
      meta: { api_version: 'v1' },
    })
  }

  if (method === 'post' && url === '/auth/register') {
    const email = String(payload.email ?? '')

    if (apiMockState.registeredEmails.has(email)) {
      return errorFromApiError(config, duplicateEmailError())
    }

    apiMockState.registeredEmails.add(email)
    // The real backend does not start a session on registration.
    return makeResponse(
      config,
      {
        success: true,
        data: { ...testUser, email, email_verified_at: null },
        meta: { api_version: 'v1' },
      },
      201,
    )
  }

  if (method === 'post' && url === '/auth/logout') {
    apiMockState.authenticated = false
    return makeResponse(config, {
      success: true,
      data: null,
      meta: { api_version: 'v1' },
    })
  }

  if (method === 'get' && url === '/categories') {
    return makeResponse(config, { data: canonicalCategoryDtos })
  }

  if (method === 'get' && (url === '/recipes' || url === '/ingredients')) {
    return makeResponse(config, laravelPage([]))
  }

  if (AUTH_ONLY_PREFIXES.some((prefix) => url.startsWith(prefix))) {
    if (!apiMockState.authenticated) {
      return errorFromApiError(
        config,
        new ApiError('Unauthenticated.', 401, 'unauthenticated'),
      )
    }
    if (method === 'get') {
      return makeResponse(config, paginatedEnvelope([]))
    }
  }

  return makeResponse(config, {
    success: true,
    data: null,
    meta: { api_version: 'v1' },
  })
}

export const mockCsrfAdapter: AxiosAdapter = async (config) =>
  makeResponse(config, null, 204)
