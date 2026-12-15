import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { QueryClientContext } from '@tanstack/react-query'
import { authService } from '../services/authService'
import { setUnauthorizedHandler } from '../services/api'
import { queryKeys } from '../services/queries/queryKeys'
import type { AuthUser, LoginPayload, RegisterPayload, UpdateProfilePayload } from '../types/auth'
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
} from './authStore'

export interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = use(QueryClientContext)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [sessionExpired, setSessionExpired] = useState(false)
  const requestId = useRef(0)
  const statusRef = useRef<AuthStatus>('loading')

  useEffect(() => {
    statusRef.current = status
  }, [status])

  /** Customer-specific cache must never survive a change of account. */
  const clearCustomerCache = useCallback(() => {
    queryClient?.removeQueries({ queryKey: queryKeys.savedRecipes.all() })
    queryClient?.removeQueries({ queryKey: queryKeys.recipeHistory.all() })
  }, [queryClient])

  const clearUser = useCallback(() => {
    requestId.current += 1
    setUser(null)
    setStatus('unauthenticated')
    clearCustomerCache()
  }, [clearCustomerCache])

  const handleUnauthorized = useCallback(() => {
    if (statusRef.current === 'authenticated') {
      setSessionExpired(true)
    }
    clearUser()
  }, [clearUser])

  const setAuthenticatedUser = useCallback(
    (authenticatedUser: AuthUser) => {
      requestId.current += 1
      clearCustomerCache()
      setSessionExpired(false)
      setUser(authenticatedUser)
      setStatus('authenticated')
    },
    [clearCustomerCache],
  )

  const refresh = useCallback(async () => {
    const currentRequestId = ++requestId.current
    setStatus('loading')

    try {
      const currentUser = await authService.getCurrentUser()
      if (requestId.current === currentRequestId) {
        setUser(currentUser)
        setStatus('authenticated')
      }
    } catch {
      if (requestId.current === currentRequestId) {
        clearUser()
      }
    }
  }, [clearUser])

  useEffect(() => {
    const initialRequestId = ++requestId.current
    let active = true

    authService
      .getCurrentUser()
      .then((currentUser) => {
        if (active && requestId.current === initialRequestId) {
          setUser(currentUser)
          setStatus('authenticated')
        }
      })
      .catch(() => {
        if (active && requestId.current === initialRequestId) {
          requestId.current += 1
          setUser(null)
          setStatus('unauthenticated')
        }
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized)

    return () => {
      setUnauthorizedHandler(null)
    }
  }, [handleUnauthorized])

  const login = useCallback(
    async (payload: LoginPayload) => {
      const authenticatedUser = await authService.login(payload)
      setAuthenticatedUser(authenticatedUser)
      return authenticatedUser
    },
    [setAuthenticatedUser],
  )

  // The registration endpoint creates an account; RegisterScreen signs in
  // with the new credentials after registration succeeds.
  const register = useCallback(
    (payload: RegisterPayload) => authService.register(payload),
    [],
  )

  const logout = useCallback(async () => {
    await authService.logout()
    setSessionExpired(false)
    clearUser()
  }, [clearUser])

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      const updatedUser = await authService.updateProfile(payload)
      setAuthenticatedUser(updatedUser)
      return updatedUser
    },
    [setAuthenticatedUser],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      sessionExpired,
      login,
      logout,
      refresh,
      register,
      updateProfile,
    }),
    [login, logout, refresh, register, updateProfile, sessionExpired, status, user],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
