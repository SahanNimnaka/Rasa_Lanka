import type { AuthUser } from '../types/auth'

export function can(user: AuthUser | null | undefined, permission: string): boolean {
  if (!user) return false
  if (user.role === 'super_admin') return true
  return (user.permissions ?? []).includes(permission)
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
