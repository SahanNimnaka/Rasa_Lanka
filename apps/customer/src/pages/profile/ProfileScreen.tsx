import { useState } from 'react'
import { BadgeCheck, ChevronRight, KeyRound, LogOut, MailWarning, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { BottomNavigation } from '../../components/navigation/BottomNavigation'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useAuth } from '../../context/authStore'
import { useToast } from '../../context/toastStore'
import { toApiError } from '../../services/api'
import { authService } from '../../services/authService'

const MENU_ITEMS = [
  { id: 'saved', label: 'Saved Recipes', to: '/saved' },
  { id: 'history', label: 'History', to: '/history' },
  { id: 'preferences', label: 'Cooking Preferences', to: '/preferences' },
  { id: 'settings', label: 'Settings', to: '/settings' },
  { id: 'about', label: 'About', to: '/about' },
] as const

function memberSince(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(date)
}

/**
 * Screen 20 — profile. Shows the account returned by `GET /auth/me`. The API
 * has no customer profile-update or password-change endpoint, so the name and
 * email are read-only; password changes use the email reset flow.
 */
export function ProfileScreen() {
  const navigate = useNavigate()
  const { logout, user } = useAuth()
  const { notify } = useToast()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isSendingReset, setIsSendingReset] = useState(false)

  const isVerified = Boolean(user?.email_verified_at)
  const since = memberSince(user?.created_at)

  async function handleSignOut() {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      notify('Could not sign out. Please try again.', 'error')
      setIsLoggingOut(false)
    }
  }

  async function handlePasswordReset() {
    if (!user) {
      return
    }
    setIsSendingReset(true)
    try {
      await authService.requestPasswordReset(user.email)
      notify(`A password reset link has been sent to ${user.email}.`, 'success')
    } catch (error) {
      const apiError = toApiError(error)
      notify(
        apiError.status === 429
          ? 'Too many requests. Please wait a minute and try again.'
          : `Could not send the reset link. ${apiError.message}`,
        'error',
      )
    } finally {
      setIsSendingReset(false)
    }
  }

  return (
    <MobileScreen aria-labelledby="profile-title" className="pb-28">
      <header className="flex min-h-11 items-center md:hidden" />

      <h1
        className="mt-[28px] font-display text-[1.75rem] leading-tight md:mt-2 md:text-4xl"
        id="profile-title"
      >
        Profile
      </h1>

      <div className="mt-[9px] grid gap-8 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)] lg:items-start">
        <div>
          <div className="hero-card flex flex-col items-center rounded-card px-4 py-5 text-center">
            <span className="flex h-[92px] w-[92px] items-center justify-center rounded-full bg-sage text-forest-green">
              <UserRound aria-hidden="true" size={40} />
            </span>
            <p className="mt-3 font-display text-[1.25rem] font-semibold leading-tight">
              {user?.name}
            </p>
            <p className="mt-1 break-all text-sm text-secondary-text">{user?.email}</p>
            <p
              className={
                isVerified
                  ? 'mt-2 flex items-center gap-1 text-xs font-semibold text-forest-green'
                  : 'mt-2 flex items-center gap-1 text-xs font-semibold text-spice-orange'
              }
            >
              {isVerified ? (
                <BadgeCheck aria-hidden="true" size={14} />
              ) : (
                <MailWarning aria-hidden="true" size={14} />
              )}
              {isVerified ? 'Email verified' : 'Email not verified'}
            </p>
            {since && (
              <p className="mt-1 text-xs text-secondary-text">Member since {since}</p>
            )}
          </div>

          <Card className="mt-4 rounded-card p-4 shadow-none">
            <h2 className="text-sm font-bold text-ink">Account security</h2>
            <p className="mt-1 text-xs leading-5 text-secondary-text">
              To change your password, we&apos;ll email you a secure reset link.
            </p>
            <Button
              className="mt-3 w-full"
              disabled={isSendingReset}
              onClick={() => void handlePasswordReset()}
              size="sm"
              variant="secondary"
            >
              <KeyRound aria-hidden="true" size={15} />
              {isSendingReset ? 'Sending link…' : 'Email me a password reset link'}
            </Button>
            <p className="mt-3 text-[11px] leading-4 text-muted">
              Editing your name or email is not available in the app yet.
            </p>
          </Card>
        </div>

        <div className="paper-panel overflow-hidden rounded-card">
          <ul className="divide-y divide-light-border">
            {MENU_ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  className="flex min-h-[62px] w-full items-center justify-between px-4 text-left text-[13px] font-semibold text-dark-text transition-colors hover:bg-warm-cream"
                  onClick={() => navigate(item.to)}
                  type="button"
                >
                  <span>{item.label}</span>
                  <ChevronRight
                    aria-hidden="true"
                    className="text-terracotta"
                    size={18}
                  />
                </button>
              </li>
            ))}
            <li>
              <button
                className="flex min-h-[52px] w-full items-center gap-2 px-4 text-left text-sm font-semibold text-chilli-red transition-colors hover:bg-chilli-red/5 disabled:opacity-50"
                disabled={isLoggingOut}
                onClick={() => void handleSignOut()}
                type="button"
              >
                <LogOut aria-hidden="true" size={16} />
                {isLoggingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </li>
          </ul>
        </div>
      </div>

      <BottomNavigation />
    </MobileScreen>
  )
}
