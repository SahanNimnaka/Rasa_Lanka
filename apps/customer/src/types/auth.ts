/** `UserResource` returned by `/auth/me`, `/auth/login` and `/auth/register`. */
export interface AuthUser {
  id: number
  name: string
  email: string
  role: string
  email_verified_at?: string | null
  created_at: string | null
  updated_at: string | null
}

export interface AuthEnvelope<T> {
  success: boolean
  data: T
  meta: {
    api_version: string
  }
}

export interface MessageResponse {
  message: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export interface UpdateProfilePayload {
  name: string
  email: string
}

export interface PasswordResetPayload {
  email: string
  token: string
  password: string
  password_confirmation: string
}

/** Signed verification link parameters (`/auth/verify-email/{id}/{hash}`). */
export interface EmailVerificationParams {
  id: string
  hash: string
  expires: string
  signature: string
}

export type ValidationDetails = Record<string, string[]>
