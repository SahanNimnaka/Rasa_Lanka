export interface AuthUser {
  id: number
  name: string
  email: string
  role: string
  account_status?: string
  mfa_enabled?: boolean
  role_label?: string | null
  permissions?: string[]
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

/** mfa_required is false when the API signs the admin in with the password alone. */
export type AdminLoginResult =
  | { mfa_required: true; email: string }
  | { mfa_required: false; id: number; name: string; email: string; role: string }

export interface MfaEnrolment {
  secret: string
  provisioning_uri: string
}

export interface MfaConfirmResult {
  mfa_enabled: true
  recovery_codes: string[]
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

export type ValidationDetails = Record<string, string[]>
