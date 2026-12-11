import { useState } from 'react'
import { BadgeCheck, ChevronRight, KeyRound, LogOut, MailWarning, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { BottomNavigation } from '../../components/navigation/BottomNavigation'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../context/authStore'
import { useToast } from '../../context/toastStore'
import { toApiError } from '../../services/api'
import { authService } from '../../services/authService'
import type { UpdateProfilePayload } from '../../types/auth'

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
 * Screen 20 — profile. Shows the account returned by `GET /auth/me`. Customers
 * can update their name and email; changing email triggers a new verification
 * email. Password changes use the email reset flow.
 */
export function ProfileScreen() {
  const navigate = useNavigate()
  const { logout, user, updateProfile } = useAuth()
  const { notify } = useToast()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isSendingReset, setIsSendingReset] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [editingEmail, setEditingEmail] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)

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

  async function handleSaveName() {
    if (!user) {
      return
    }
    setIsSaving(true)
    setNameError(null)
    try {
      const updated = await updateProfile({
        name: user.name,
        email: user.email,
      })
      setEditingName(false)
      notify('Name updated.', 'success')
      return updated
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 422 && apiError.details?.name) {
        setNameError(apiError.details.name[0])
      } else {
        notify(`Could not update name. ${apiError.message}`, 'error')
      }
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveEmail() {
    if (!user) {
      return
    }
    setIsSaving(true)
    setEmailError(null)
    try {
      const updated = await updateProfile({
        name: user.name,
        email: user.email,
      })
      setEditingEmail(false)
      if (updated.email !== user.email) {
        notify('A verification email has been sent to your new address.', 'success')
      } else {
        notify('Email updated.', 'success')
      }
      return updated
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 422 && apiError.details?.email) {
        setEmailError(apiError.details.email[0])
      } else {
        notify(`Could not update email. ${apiError.message}`, 'error')
      }
    } finally {
      setIsSaving(false)
    }
  }

  function handleNameChange(value: string) {
    if (user) {
      setNameError(null)
      user.name = value
    }
  }

  function handleEmailChange(value: string) {
    if (user) {
      setEmailError(null)
      user.email = value
    }
  }

  return (
    <MobileScreen aria-labelledby="profile-title" className="pb-28">
      <header className="flex min-h-11 items-center" />

      <h1
        className="mt-[28px] font-display text-[1.75rem] leading-tight"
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
          </Card>

          <Card className="mt-4 rounded-card p-4 shadow-none">
            <h2 className="text-sm font-bold text-ink">Profile details</h2>

            <Input
              label="Name"
              value={user?.name ?? ''}
              onChange={(event) => handleNameChange(event.target.value)}
              error={nameError}
              disabled={!editingName || isSaving}
            />

            <div className="mt-2 flex gap-2">
              <Button
                className="flex-1"
                disabled={isSaving || !editingName}
                onClick={handleSaveName}
                size="sm"
                variant="secondary"
              >
                {isSaving ? 'Saving…' : editingName ? 'Save name' : 'Edit name'}
              </Button>
              {editingName && (
                <Button
                  className="flex-1 text-xs"
                  onClick={() => setEditingName(false)}
                  size="sm"
                  variant="outline"
                >
                  Cancel
                </Button>
              )}
            </div>

            <Input
              className="mt-4"
              label="Email address"
              value={user?.email ?? ''}
              onChange={(event) => handleEmailChange(event.target.value)}
              error={emailError}
              disabled={!editingEmail || isSaving}
            />

            <div className="mt-2 flex gap-2">
              <Button
                className="flex-1"
                disabled={isSaving || !editingEmail}
                onClick={handleSaveEmail}
                size="sm"
                variant="secondary"
              >
                {isSaving ? 'Saving…' : editingEmail ? 'Save email' : 'Edit email'}
              </Button>
              {editingEmail && (
                <Button
                  className="flex-1 text-xs"
                  onClick={() => setEditingEmail(false)}
                  size="sm"
                  variant="outline"
                >
                  Cancel
                </Button>
              )}
            </div>

            <p className="mt-3 text-[11px] leading-4 text-muted">
              Changing your email address sends a new verification email.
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
