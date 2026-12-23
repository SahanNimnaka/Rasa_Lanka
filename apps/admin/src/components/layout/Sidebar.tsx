import { NavLink } from 'react-router-dom'
import { LogOut, Shield } from 'lucide-react'
import { sections } from './navigation'
import { useAuth } from '../../context/authContext'
import { can } from '../../utils/permissions'
import { cn } from '../../utils/cn'

export function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col border-r border-white/5 bg-sidebar text-white print:hidden">
      <div className="px-5 pt-5 pb-4">
        <div className="rounded-control bg-white px-3 py-2">
          <img
            alt="RasaLanka"
            className="h-auto w-full max-w-[170px]"
            height={45}
            src="/rasalanka-lockup.svg"
            width={170}
          />
        </div>
        <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-white/55 uppercase">
          <Shield className="h-3.5 w-3.5 text-amber" />
          Admin console
        </span>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {sections.map((section) => {
          const items = section.items.filter((item) => can(user, item.permission))
          if (items.length === 0) return null
          return (
            <div key={section.title}>
              <p className="mb-1 px-3 text-[11px] font-semibold tracking-wider text-white/40 uppercase">
                {section.title}
              </p>
              {items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    className={({ isActive }) =>
                      cn(
                        'relative flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-white/10 text-white before:absolute before:inset-y-1.5 before:-left-3 before:w-1 before:rounded-r before:bg-amber'
                          : 'text-white/70 hover:bg-white/5 hover:text-white',
                      )
                    }
                    key={item.path}
                    to={item.path}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </NavLink>
                )
              })}
            </div>
          )
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <button
          className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/5 hover:text-white"
          onClick={() => logout()}
          type="button"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </aside>
  )
}
