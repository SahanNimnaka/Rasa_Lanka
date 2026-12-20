import { NavLink } from 'react-router-dom'
import {
  Activity,
  Apple,
  BarChart3,
  BookOpen,
  Carrot,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useAuth } from '../../context/authContext'
import { can } from '../../utils/permissions'
import { cn } from '../../utils/cn'

const sections = [
  {
    title: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.view' },
      { path: '/reports', label: 'Reports', icon: BarChart3, permission: 'dashboard.view' },
    ],
  },
  {
    title: 'Content',
    items: [
      { path: '/recipes', label: 'Recipes', icon: BookOpen, permission: 'recipes.view' },
      { path: '/ingredients', label: 'Ingredients', icon: Carrot, permission: 'ingredients.view' },
      { path: '/nutrition', label: 'Nutrition', icon: Apple, permission: 'ingredients.view' },
      { path: '/categories', label: 'Categories', icon: FolderTree, permission: 'categories.view' },
    ],
  },
  {
    title: 'People',
    items: [
      { path: '/users', label: 'Users', icon: Users, permission: 'users.view' },
      { path: '/roles', label: 'Roles & permissions', icon: KeyRound, permission: 'roles.view' },
    ],
  },
  {
    title: 'System',
    items: [
      { path: '/activity', label: 'Activity log', icon: Activity, permission: 'audit.view' },
      { path: '/settings', label: 'Settings', icon: Settings, permission: 'admin.profile.view' },
      { path: '/mfa/enrol', label: 'MFA enrolment', icon: ShieldCheck, permission: 'admin.profile.view' },
    ],
  },
]

export function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <aside className="fixed inset-y-0 left-0 z-20 flex w-64 flex-col bg-gradient-to-b from-[#1f4d2b] via-[#2E5E3E] to-[#2F7A3E] text-white shadow-xl print:hidden">
      <div className="p-5 pb-3">
        <div className="rounded-card bg-white p-3 shadow-card">
        <img
          alt="RasaLanka"
          className="h-auto w-full max-w-[200px]"
          height={53}
          src="/rasalanka-lockup.svg"
          width={200}
        />
        </div>
        <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#c9e8cf]">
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
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#a7d8b0]">
                {section.title}
              </p>
              {items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-amber text-curry-brown shadow-lg font-semibold'
                          : 'text-white/85 hover:bg-white/10 hover:text-white',
                      )
                    }
                    key={item.path}
                    to={item.path}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    {item.label}
                  </NavLink>
                )
              })}
            </div>
          )
        })}
      </nav>

      <div className="border-t border-white/15 p-4">
        {user && (
          <div className="mb-3 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber text-sm font-semibold text-curry-brown">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <p className="truncate text-xs text-[#c9e8cf]">{user.role_label ?? user.role}</p>
            </div>
          </div>
        )}
        <button
          className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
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
