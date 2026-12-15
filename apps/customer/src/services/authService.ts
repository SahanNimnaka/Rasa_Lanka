import { apiClient, bootstrapCsrf, toApiError } from './api'
import type {
  AuthEnvelope,
  AuthUser,
  LoginPayload,
  MessageResponse,
  PasswordResetPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from '../types/auth'

async function unwrap<T>(response: { data: AuthEnvelope<T> }): Promise<T> {
  return response.data.data
}

export const authService = {
  /**
   * Creates a customer account. The caller signs in with the new credentials
   * after registration succeeds.
   */
  async register(payload: RegisterPayload): Promise<AuthUser> {
    await bootstrapCsrf()
    return unwrap(
      await apiClient.post<AuthEnvelope<AuthUser>>('/auth/register', payload),
    )
  },

  async login(payload: LoginPayload): Promise<AuthUser> {
    await bootstrapCsrf()
    return unwrap(
      await apiClient.post<AuthEnvelope<AuthUser>>('/auth/login', payload),
    )
  },

  async logout(): Promise<void> {
    await bootstrapCsrf()

    try {
      await apiClient.post('/auth/logout')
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
        await apiClient.post('/auth/logout')
      } catch (retryError) {
        if (toApiError(retryError).status === 401) {
          return
        }

        throw retryError
      }
    }
  },

  async getCurrentUser(): Promise<AuthUser> {
    return unwrap(await apiClient.get<AuthEnvelope<AuthUser>>('/auth/me'))
  },

  /** `POST /auth/password/reset-request` — response never reveals if the email exists. */
  async requestPasswordReset(email: string): Promise<MessageResponse> {
    try {
      await bootstrapCsrf()
      return await unwrap(
        await apiClient.post<AuthEnvelope<MessageResponse>>(
          '/auth/password/reset-request',
          { email },
        ),
      )
    } catch (error) {
      throw toApiError(error)
    }
  },

  /** `POST /auth/password/reset` */
  async resetPassword(payload: PasswordResetPayload): Promise<MessageResponse> {
    try {
      await bootstrapCsrf()
      return await unwrap(
        await apiClient.post<AuthEnvelope<MessageResponse>>(
          '/auth/password/reset',
          payload,
        ),
      )
    } catch (error) {
      throw toApiError(error)
    }
  },

  /** `PATCH /auth/me` — updates the caller's name and/or email. */
  async updateProfile(payload: UpdateProfilePayload): Promise<AuthUser> {
    await bootstrapCsrf()
    return unwrap(
      await apiClient.patch<AuthEnvelope<AuthUser>>('/auth/me', payload),
    )
  },

  /** `POST /me/ingredient-images` — uploads a validated ingredient image. */
  async uploadIngredientImage(file: File): Promise<{
    id: string
    storageKey: string
    url: string | null
    originalName: string
    mimeType: string
    fileSize: number
    expiresAt: string
  }> {
    await bootstrapCsrf()
    const formData = new FormData()
    formData.append('image', file)

    const response = await apiClient.post(
      '/me/ingredient-images',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    )

    return unwrap(response)
  },
}
