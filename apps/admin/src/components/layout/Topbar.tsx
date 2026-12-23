import { ChevronRight } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/authContext'
import { sections } from './navigation'

/** Where the admin is (section › page) and who is signed in. */
export function Topbar() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const match = sections
    .flatMap((section) => section.items.map((item) => ({ section: section.title, item })))
    .find(({ item }) => pathname === item.path || pathname.startsWith(`${item.path}/`))

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-light-border bg-white/85 px-6 backdrop-blur print:hidden">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
        <span className="text-muted">{match?.section ?? 'Admin'}</span>
        {match && (
          <>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-muted/60" />
            <span className="font-medium text-foreground">{match.item.label}</span>
          </>
        )}
      </nav>
      {user && (
        <div className="flex items-center gap-3">
          <div className="text-right leading-tight">
            <p className="text-sm font-medium text-foreground">{user.name}</p>
            <p className="text-xs text-muted">{user.role_label ?? user.role}</p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-forest-green text-xs font-semibold text-white"
          >
            {user.name.charAt(0).toUpperCase()}
          </span>
        </div>
      )}
    </header>
  )
}
