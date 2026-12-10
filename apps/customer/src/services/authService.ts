import { apiClient, bootstrapCsrf, toApiError } from './api'
import type {
  AuthEnvelope,
  AuthUser,
  EmailVerificationParams,
  LoginPayload,
  MessageResponse,
  PasswordResetPayload,
  RegisterPayload,
} from '../types/auth'

async function unwrap<T>(response: { data: AuthEnvelope<T> }): Promise<T> {
  return response.data.data
}

/**
 * The login endpoint answers 403 when the credentials are correct but the
 * email address has not been verified yet (`AuthController@login`).
 */
export function isEmailNotVerifiedError(error: unknown): boolean {
  const apiError = toApiError(error)
  return (
    apiError.status === 403 &&
    /verif/i.test(apiError.message)
  )
}

export const authService = {
  /**
   * Creates a customer account. The backend sends a verification email and
   * does NOT start a session, so the caller must not treat the user as
   * signed in.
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

  /** `GET /auth/verify-email/{id}/{hash}?expires=…&signature=…` */
  async verifyEmail(params: EmailVerificationParams): Promise<MessageResponse> {
    try {
      return await unwrap(
        await apiClient.get<AuthEnvelope<MessageResponse>>(
          `/auth/verify-email/${encodeURIComponent(params.id)}/${encodeURIComponent(params.hash)}`,
          { params: { expires: params.expires, signature: params.signature } },
        ),
      )
    } catch (error) {
      throw toApiError(error)
    }
  },

  /** `POST /auth/verify-email/resend` — response never reveals if the email exists. */
  async resendVerificationEmail(email: string): Promise<MessageResponse> {
    try {
      await bootstrapCsrf()
      return await unwrap(
        await apiClient.post<AuthEnvelope<MessageResponse>>(
          '/auth/verify-email/resend',
          { email },
        ),
      )
    } catch (error) {
      throw toApiError(error)
    }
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
}
