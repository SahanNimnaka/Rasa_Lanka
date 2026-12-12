import { createContext, use } from 'react'
import type { AuthUser, LoginPayload, RegisterPayload, UpdateProfilePayload } from '../types/auth'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  isAuthenticated: boolean
  /** True when an authenticated session was ended by a 401 from the API. */
  sessionExpired?: boolean
  login: (payload: LoginPayload) => Promise<AuthUser>
  /** Creates the account only; the customer must verify email, then log in. */
  register: (payload: RegisterPayload) => Promise<AuthUser>
  logout: () => Promise<void>
  refresh: () => Promise<void>
  /** Updates the caller's name and/or email. Email change triggers re-verification. */
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthUser>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = use(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}

/** Like useAuth, but returns null outside AuthProvider (shared layout pieces). */
export function useOptionalAuth(): AuthContextValue | null {
  return use(AuthContext)
}
