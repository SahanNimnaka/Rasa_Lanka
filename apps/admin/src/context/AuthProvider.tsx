import { useState, useEffect, type ReactNode } from 'react'
import { AuthContext } from './authContext'
import { authService } from '../services'
import type { AuthUser } from '../types/auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    authService
      .getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false))
  }, [])

  const completeLogin = async (): Promise<void> => {
    setUser(await authService.getCurrentUser())
  }

  const logout = async (): Promise<void> => {
    await authService.logout()
    setUser(null)
  }

  const fetchUser = async (): Promise<void> => {
    try {
      const currentUser = await authService.getCurrentUser()
      setUser(currentUser)
    } catch {
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, completeLogin, logout, fetchUser }}>
      {children}
    </AuthContext.Provider>
  )
}
