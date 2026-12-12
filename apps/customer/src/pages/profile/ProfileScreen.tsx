import { useState, type FormEvent } from 'react'
import {
  BadgeCheck,
  Bookmark,
  ChevronRight,
  Clock,
  Info,
  KeyRound,
  LogOut,
  MailWarning,
  PencilLine,
  Settings,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { BottomNavigation } from '../../components/navigation/BottomNavigation'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../context/authStore'
import { useToast } from '../../context/toastStore'
import { useRecipeHistory, useSavedRecipes } from '../../hooks/queries'
import { toApiError } from '../../services/api'
import { authService } from '../../services/authService'

const MENU_ITEMS: Array<{ id: string; label: string; hint: string; to: string; icon: LucideIcon; tone: string }> = [
  { id: 'saved', label: 'Saved Recipes', hint: 'Dishes you bookmarked', to: '/saved', icon: Bookmark, tone: 'bg-terracotta/10 text-terracotta' },
  { id: 'history', label: 'History', hint: 'Recipes you viewed', to: '/history', icon: Clock, tone: 'bg-sage text-forest-green' },
  { id: 'preferences', label: 'Cooking Preferences', hint: 'Diet and spice level', to: '/preferences', icon: SlidersHorizontal, tone: 'bg-spice-orange/10 text-spice-orange' },
  { id: 'settings', label: 'Settings', hint: 'Theme and app options', to: '/settings', icon: Settings, tone: 'bg-ink/5 text-ink' },
  { id: 'about', label: 'About', hint: 'RasaLanka and photo credits', to: '/about', icon: Info, tone: 'bg-sage text-forest-green' },
]

function memberSince(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(date)
}

function initials(name: string | undefined): string {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? []
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0]?.slice(0, 2) ?? '')).toUpperCase()
}

/**
 * Screen 20 — profile. Shows the account returned by `GET /auth/me` with the
 * customer's saved and viewed counts. Name and email can be edited
 * (`PATCH /me`); a new email address must be verified again. Password
 * changes use the email reset flow.
 */
export function ProfileScreen() {
  const navigate = useNavigate()
  const { logout, updateProfile, user } = useAuth()
  const { notify } = useToast()
  const savedQuery = useSavedRecipes()
  const historyQuery = useRecipeHistory()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isSendingReset, setIsSendingReset] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftEmail, setDraftEmail] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string }>({})

  const isVerified = Boolean(user?.email_verified_at)
  const since = memberSince(user?.created_at)
  const savedCount = savedQuery.data?.pages[0]?.pagination.total
  const viewedCount = historyQuery.data?.pages[0]?.pagination.total

  function startEditing() {
    setDraftName(user?.name ?? '')
    setDraftEmail(user?.email ?? '')
    setFieldErrors({})
    setIsEditing(true)
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!user) {
      return
    }
    const name = draftName.trim()
    const email = draftEmail.trim()
    if (!name || !email) {
      setFieldErrors({
        name: name ? undefined : 'Enter your name.',
        email: email ? undefined : 'Enter your email address.',
      })
      return
    }
    setIsSaving(true)
    setFieldErrors({})
    try {
      const updated = await updateProfile({ name, email })
      setIsEditing(false)
      notify(
        updated.email !== user.email
          ? 'Profile saved. Check your new email address for a verification link.'
          : 'Profile saved.',
        'success',
      )
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 422 && (apiError.details?.name || apiError.details?.email)) {
        setFieldErrors({
          name: apiError.details?.name?.[0],
          email: apiError.details?.email?.[0],
        })
      } else {
        notify(`Could not save your profile. ${apiError.message}`, 'error')
      }
    } finally {
      setIsSaving(false)
    }
  }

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
      <h1
        className="mt-10 font-display text-[1.9rem] leading-tight font-semibold md:mt-4 md:text-4xl"
        id="profile-title"
      >
        Profile
      </h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(300px,0.85fr)_minmax(0,1.15fr)] lg:items-start">
        <div className="grid gap-4">
          <section
            aria-label="Your account"
            className="relative overflow-hidden rounded-[24px] bg-forest-green px-5 pt-6 pb-5 text-white shadow-elevated"
          >
            <div
              aria-hidden="true"
              className="absolute -top-16 -right-12 h-44 w-44 rounded-full bg-terracotta/50 blur-2xl"
            />
            <div className="relative flex items-center gap-4">
              <span
                aria-hidden="true"
                className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-white font-display text-2xl font-semibold text-forest-green ring-4 ring-white/20"
              >
                {initials(user?.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[1.3rem] leading-tight font-semibold">
                  {user?.name}
                </p>
                <p className="mt-0.5 truncate text-sm text-white/80">{user?.email}</p>
                <p
                  className={
                    isVerified
                      ? 'mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold'
                      : 'mt-2 inline-flex items-center gap-1 rounded-full bg-spice-orange px-2.5 py-0.5 text-xs font-semibold'
                  }
                >
                  {isVerified ? (
                    <BadgeCheck aria-hidden="true" size={13} />
                  ) : (
                    <MailWarning aria-hidden="true" size={13} />
                  )}
                  {isVerified ? 'Email verified' : 'Email not verified'}
                </p>
              </div>
            </div>

            <div className="relative mt-5 grid grid-cols-2 gap-2">
              <button
                className="rounded-2xl bg-white/10 px-3 py-2.5 text-left transition-colors hover:bg-white/15"
                onClick={() => navigate('/saved')}
                type="button"
              >
                <span className="block font-display text-xl font-semibold">{savedCount ?? '–'}</span>
                <span className="block text-[11px] text-white/80">Saved recipes</span>
              </button>
              <button
                className="rounded-2xl bg-white/10 px-3 py-2.5 text-left transition-colors hover:bg-white/15"
                onClick={() => navigate('/history')}
                type="button"
              >
                <span className="block font-display text-xl font-semibold">{viewedCount ?? '–'}</span>
                <span className="block text-[11px] text-white/80">Recipes viewed</span>
              </button>
            </div>
            {since && (
              <p className="relative mt-3 text-xs text-white/70">Member since {since}</p>
            )}
          </section>

          <Card className="rounded-card p-4 shadow-none sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-ink">Profile details</h2>
              {!isEditing && (
                <Button onClick={startEditing} size="sm" variant="ghost">
                  <PencilLine aria-hidden="true" size={15} />
                  Edit profile
                </Button>
              )}
            </div>

            {isEditing ? (
              <form className="mt-3 grid gap-3" noValidate onSubmit={(event) => void handleSave(event)}>
                <Input
                  autoComplete="name"
                  disabled={isSaving}
                  error={fieldErrors.name}
                  label="Name"
                  onChange={(event) => setDraftName(event.target.value)}
                  value={draftName}
                />
                <Input
                  autoComplete="email"
                  disabled={isSaving}
                  error={fieldErrors.email}
                  label="Email address"
                  onChange={(event) => setDraftEmail(event.target.value)}
                  type="email"
                  value={draftEmail}
                />
                <p className="text-[11px] leading-4 text-muted">
                  Changing your email address sends a new verification email.
                </p>
                <div className="flex gap-2">
                  <Button className="flex-1" disabled={isSaving} size="sm" type="submit">
                    {isSaving ? 'Saving…' : 'Save changes'}
                  </Button>
                  <Button
                    className="flex-1"
                    disabled={isSaving}
                    onClick={() => setIsEditing(false)}
                    size="sm"
                    variant="secondary"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <dl className="mt-3 grid gap-3 text-sm">
                <div>
                  <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">Name</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{user?.name}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">Email</dt>
                  <dd className="mt-0.5 font-semibold break-all text-ink">{user?.email}</dd>
                </div>
              </dl>
            )}
          </Card>

          <Card className="rounded-card p-4 shadow-none sm:p-4">
            <h2 className="font-display text-base font-semibold text-ink">Account security</h2>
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
        </div>

        <div className="grid gap-4">
          <nav aria-label="Profile menu" className="paper-panel overflow-hidden rounded-card">
            <ul className="divide-y divide-light-border">
              {MENU_ITEMS.map(({ hint, icon: Icon, id, label, to, tone }) => (
                <li key={id}>
                  <button
                    aria-label={label}
                    className="flex min-h-[64px] w-full items-center gap-3 px-4 text-left transition-colors hover:bg-warm-cream"
                    onClick={() => navigate(to)}
                    type="button"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}
                    >
                      <Icon size={18} />
                    </span>
                    <span aria-hidden="true" className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-dark-text">{label}</span>
                      <span className="block text-xs text-muted">{hint}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="text-terracotta" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <button
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-card border border-chilli-red/25 bg-white text-sm font-semibold text-chilli-red transition-colors hover:bg-chilli-red/5 disabled:opacity-50"
            disabled={isLoggingOut}
            onClick={() => void handleSignOut()}
            type="button"
          >
            <LogOut aria-hidden="true" size={16} />
            {isLoggingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>

      <BottomNavigation />
    </MobileScreen>
  )
}
