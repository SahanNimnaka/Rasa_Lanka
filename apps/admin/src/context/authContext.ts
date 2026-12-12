import { createContext, useContext } from 'react'
import type { AuthUser } from '../types/auth'

export interface AuthContextType {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  /** Called once the MFA step succeeded: loads the signed-in admin. */
  completeLogin: () => Promise<void>
  logout: () => Promise<void>
  fetchUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextType | null>(null)


export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
