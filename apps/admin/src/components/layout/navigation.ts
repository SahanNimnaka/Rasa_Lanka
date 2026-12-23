/** The admin menu: shared by the sidebar and the top bar's breadcrumb. */
import {
  Activity,
  Apple,
  BarChart3,
  BookOpen,
  Carrot,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react'

export const sections = [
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
