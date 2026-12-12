import { useSyncExternalStore } from 'react'
import { Bookmark, House, Search, UserRound } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useOptionalAuth } from '../../context/authStore'
import { BrandLogo } from '../BrandLogo'
import { cn } from '../../utils/cn'

const items = [
  { label: 'Home', to: '/home', icon: House },
  { label: 'Search', to: '/search', icon: Search },
  { label: 'Saved Recipes', to: '/saved', icon: Bookmark },
  { label: 'Profile', to: '/profile', icon: UserRound },
] as const

function subscribeToDesktopViewport(onChange: () => void) {
  if (!window.matchMedia) {
    return () => {}
  }

  const mediaQuery = window.matchMedia('(min-width: 768px)')
  mediaQuery.addEventListener('change', onChange)
  return () => mediaQuery.removeEventListener('change', onChange)
}

function isDesktopViewport() {
  return window.matchMedia?.('(min-width: 768px)').matches ?? false
}

export function DesktopNavigation() {
  const { pathname } = useLocation()
  const auth = useOptionalAuth()
  const isDesktop = useSyncExternalStore(
    subscribeToDesktopViewport,
    isDesktopViewport,
    () => false,
  )

  if (!isDesktop) {
    return null
  }

  return (
    <header className="desktop-nav sticky top-0 z-30 hidden border-b border-light-border md:block">
      <div className="mx-auto flex min-h-[72px] max-w-[1240px] items-center justify-between gap-8 px-8 lg:px-10">
        <BrandLogo
          imageAlt="RasaLanka logo"
          size="md"
          src="/rasalanka-logo.svg"
        />
        <nav aria-label="Primary navigation">
          <ul className="flex items-center gap-2">
            {items.map(({ icon: Icon, label, to }) => {
              const isActive =
                pathname === to ||
                (to === '/search' &&
                  (pathname.startsWith('/recipes/') ||
                    pathname.startsWith('/cooking/') ||
                    pathname.startsWith('/ingredients/'))) ||
                (to === '/profile' &&
                  ['/preferences', '/settings', '/history', '/about'].includes(
                    pathname,
                  ))

              return (
                <li key={to}>
                  <NavLink
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'desktop-nav-link inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors',
                      isActive && 'font-bold',
                    )}
                    to={to}
                  >
                    <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
                    {label}
                  </NavLink>
                </li>
              )
            })}
            {auth && !auth.user && auth.status !== 'loading' && (
              <li className="ml-2">
                <Link
                  className="inline-flex min-h-11 items-center rounded-xl bg-terracotta px-5 text-sm font-semibold text-white transition-colors hover:bg-terracotta/90"
                  to="/login"
                >
                  Log in
                </Link>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  )
}
