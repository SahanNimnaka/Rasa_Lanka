import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthProvider'
import { Shield, Users, LayoutDashboard, LogOut, BookOpen, Settings, Activity, LayoutList, ShieldCheck } from 'lucide-react'
import { cn } from '../../utils/cn'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/customers', label: 'Customers', icon: Users },
  { path: '/recipes', label: 'Recipes', icon: BookOpen },
  { path: '/settings', label: 'Settings', icon: Settings },
  { path: '/audit-log', label: 'Audit Log', icon: Activity },
  { path: '/categories', label: 'Categories', icon: LayoutList },
  { path: '/ingredients', label: 'Ingredients', icon: Shield },
  { path: '/mfa/enrol', label: 'MFA Enrolment', icon: ShieldCheck },
]

export function Sidebar() {
  const { user, logout } = useAuth()
  const location = useLocation()

  return (
    <aside className="fixed inset-y-0 left-0 z-20 w-64 bg-white border-r border-light-border">
      <div className="p-5">
        <div className="flex items-center gap-2 mb-8">
          <Shield className="h-6 w-6 text-terracotta" />
          <span className="text-lg font-bold text-foreground">Admin</span>
        </div>

        <nav>
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-control text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-terracotta/10 text-terracotta border-terracotta/20'
                    : 'text-muted hover:bg-accent hover:text-foreground',
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="mt-auto pt-6 border-t border-light-border">
          <button
            onClick={() => logout()}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-control text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Logout
          </button>
          {user && (
            <p className="text-xs text-muted mt-2">{user.email}</p>
          )}
        </div>
      </div>
    </aside>
  )
}
