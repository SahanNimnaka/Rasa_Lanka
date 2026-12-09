import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ChevronRight, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { BottomNavigation } from '../../components/navigation/BottomNavigation'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { WireframeImagePlaceholder } from '../../components/ui/WireframeImagePlaceholder'
import { useAppState } from '../../context/appStateStore'
import { useAuth } from '../../context/authStore'
import { profileSchema, type ProfileValues } from '../../services/validation'

const MENU_ITEMS = [
  {
    id: 'preferences',
    label: 'Cooking Preferences',
    to: '/preferences',
  },
  { id: 'saved', label: 'Saved Recipes', to: '/saved' },
  { id: 'history', label: 'History', to: '/history' },
  { id: 'settings', label: 'Settings', to: '/settings' },
  { id: 'about', label: 'About', to: '/about' },
] as const

export function ProfileScreen() {
  const navigate = useNavigate()
  const { profile, updateProfile } = useAppState()
  const { user, logout } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [status, setStatus] = useState('')

  const {
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: profile.fullName },
  })

  function openEditor() {
    reset({ fullName: profile.fullName })
    setIsEditing(true)
    setStatus('')
  }

  function saveProfile(values: ProfileValues) {
    updateProfile(values)
    setIsEditing(false)
    setStatus('Profile updated locally.')
  }

  async function handleSignOut() {
    setStatus('')
    setIsLoggingOut(true)

    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setStatus('Could not sign out. Please try again.')
    } finally {
      setIsLoggingOut(false)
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

      <div className="mt-[9px] grid gap-[43px] lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)] lg:items-start">
        <div>
          <div className="hero-card flex flex-col items-center rounded-card px-4 py-4 text-center">
            <div className="rounded-full bg-sage p-1.5">
              <WireframeImagePlaceholder
                accessibleLabel="Profile image placeholder"
                className="h-[92px] w-[92px] border-forest-green/15 bg-white text-muted"
                label="Profile image"
              />
            </div>
            <p className="mt-[10px] font-display text-[1.25rem] font-semibold leading-tight">
              {user?.name ?? profile.fullName}
            </p>
            <p className="sr-only">{user?.email ?? 'Local demo profile'}</p>
            {user ? (
              <p className="sr-only">Signed in as {user.email}.</p>
            ) : (
              <p className="sr-only">Demo profile — no account is signed in.</p>
            )}
          </div>

          {!isEditing ? (
            <Button
              aria-label="Edit profile"
              className="mx-auto mt-[7px] block h-[38px] w-[180px] text-xs"
              onClick={openEditor}
              variant="secondary"
            >
              Edit Profile
            </Button>
          ) : (
            <Card className="mt-5 rounded-card border-progress-track/50 p-4 shadow-none">
              <form className="grid gap-3" onSubmit={handleSubmit(saveProfile)}>
                <Input
                  autoComplete="name"
                  error={errors.fullName?.message}
                  label="Full name"
                  {...register('fullName')}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={() => setIsEditing(false)}
                    variant="secondary"
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Save</Button>
                </div>
              </form>
            </Card>
          )}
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
                className="flex min-h-[48px] w-full items-center gap-2 px-4 text-left text-xs font-semibold text-chilli-red transition-colors hover:bg-chilli-red/5 disabled:opacity-50"
                disabled={isLoggingOut}
                onClick={handleSignOut}
                type="button"
              >
                <LogOut aria-hidden="true" size={15} />
                {isLoggingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </li>
          </ul>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {status}
      </p>

      <BottomNavigation />
    </MobileScreen>
  )
}
