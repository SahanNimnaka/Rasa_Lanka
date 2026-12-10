import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/authStore'
import { getPostAuthPath } from '../../utils/authRedirect'

export interface GuestRouteProps {
  children: ReactNode
}

/**
 * Guest-only screens (login, register, password recovery). Signed-in
 * customers are sent on to where they were going. While the session check is
 * still running the guest screen stays visible, so the form is never blocked
 * by a slow `/auth/me`.
 */
export function GuestRoute({ children }: GuestRouteProps) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'authenticated') {
    return <Navigate replace to={getPostAuthPath(location)} />
  }

  return <>{children}</>
}
