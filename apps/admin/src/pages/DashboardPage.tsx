import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  BookOpen,
  Bookmark,
  Carrot,
  Eye,
  FolderTree,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { dashboardService } from '../services'
import { useAuth } from '../context/authContext'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { humanize, statusTone } from '../utils/format'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { AreaChart } from '../components/charts/AreaChart'
import { DonutChart } from '../components/charts/DonutChart'
import { ColumnChart } from '../components/charts/ColumnChart'
import { can, formatDate } from '../utils/permissions'

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const { user } = useAuth()
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: dashboardService.getStats,
  })

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <LoadingIndicator label="Loading dashboard..." />
      </div>
    )
  }

  if (error || !stats) {
    return (
      <Card className="py-10 text-center">
        <p className="text-destructive">Failed to load dashboard statistics.</p>
      </Card>
    )
  }

  const quickActions = [
    { to: '/recipes/create', label: 'New recipe', icon: Plus, show: can(user, 'recipes.create') },
    { to: '/users', label: 'Manage users', icon: Users, show: can(user, 'users.view') },
    { to: '/ingredients', label: 'Ingredients', icon: Carrot, show: can(user, 'ingredients.view') },
    { to: '/categories', label: 'Categories', icon: FolderTree, show: can(user, 'categories.view') },
  ].filter((action) => action.show)

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-forest-green">
        <div>
          <p className="text-sm text-muted">{greeting()},</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{user?.name ?? 'Admin'}</h1>
          <p className="mt-1 text-sm text-muted">
            <span className="font-medium text-foreground">{stats.published_recipes}</span> recipes live ·{' '}
            <span className="font-medium text-foreground">{stats.total_customers}</span> customers ·{' '}
            <span className="font-medium text-foreground">{stats.new_customers_7d}</span> joined this week
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickActions.map(({ to, label, icon: Icon }, index) => (
            <Link
              className={
                index === 0
                  ? 'inline-flex items-center gap-2 rounded-control bg-forest-green px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#244b31]'
                  : 'inline-flex items-center gap-2 rounded-control border border-light-border bg-white px-3 py-2 text-sm font-medium text-foreground transition hover:bg-accent'
              }
              key={to}
              to={to}
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi icon={Users} label="Customers" tone="bg-terracotta/10 text-terracotta" value={stats.total_customers}
          hint={`${stats.active_customers} active · ${stats.suspended_customers} suspended`} />
        <Kpi icon={BookOpen} label="Recipes" tone="bg-leaf/10 text-leaf" value={stats.total_recipes}
          hint={`${stats.published_recipes} published · ${stats.draft_recipes} not live`} />
        <Kpi icon={Carrot} label="Ingredients" tone="bg-amber/15 text-[#9a6a00]" value={stats.total_ingredients}
          hint={`${stats.active_ingredients} active`} />
        <Kpi icon={ShieldCheck} label="Admins" tone="bg-curry-brown/10 text-curry-brown" value={stats.total_admins}
          hint={`${stats.total_categories} recipe categories`} />
        <Kpi icon={UserPlus} label="New this week" tone="bg-leaf/10 text-leaf" value={stats.new_customers_7d}
          hint="customer sign-ups, last 7 days" />
        <Kpi icon={Bookmark} label="Saved recipes" tone="bg-terracotta/10 text-terracotta" value={stats.total_saves}
          hint="saves by all customers" />
        <Kpi icon={Eye} label="Recipe views" tone="bg-amber/15 text-[#9a6a00]" value={stats.total_recipe_views}
          hint="recorded in customer history" />
        <Kpi icon={FolderTree} label="Categories" tone="bg-curry-brown/10 text-curry-brown" value={stats.total_categories}
          hint="recipe groups" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <h2 className="mb-1 font-semibold text-foreground">Last 14 days</h2>
          <p className="mb-3 text-xs text-muted">Customer sign-ups and recipe views per day</p>
          <AreaChart
            data={stats.daily_trend}
            height={240}
            series={[
              { key: 'recipe_views', label: 'Recipe views', colour: '#2F7A3E' },
              { key: 'signups', label: 'Sign-ups', colour: '#B9442B' },
            ]}
          />
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold text-foreground">Recipe status</h2>
          <DonutChart centreLabel="recipes" data={stats.recipes_by_status.filter((r) => r.count > 0).map((r) => ({ name: r.status, count: r.count }))} />
          <h2 className="mb-3 mt-6 font-semibold text-foreground">Most saved recipes</h2>
          {stats.top_saved_recipes.length === 0 ? (
            <p className="text-sm text-muted">No recipes saved yet.</p>
          ) : (
            <ol className="space-y-2">
              {stats.top_saved_recipes.map((recipe, index) => (
                <li className="flex items-center justify-between gap-2 text-sm" key={recipe.id}>
                  <Link className="truncate hover:text-terracotta" to={`/recipes/${recipe.id}`}>
                    <span className="mr-2 text-muted">{index + 1}.</span>
                    {recipe.title ?? `Recipe #${recipe.id}`}
                  </Link>
                  <Badge tone="brand">{recipe.saves}</Badge>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <h2 className="mb-4 font-semibold text-foreground">Recipes by category</h2>
          <ColumnChart data={stats.recipes_by_category} />
        </Card>
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Newest accounts</h2>
            {can(user, 'users.view') && (
              <Link className="text-sm text-terracotta hover:underline" to="/users">
                View all
              </Link>
            )}
          </div>
          <ul className="space-y-3">
            {stats.recent_users.map((account) => (
              <li className="flex items-center gap-3" key={account.id}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-terracotta/10 font-semibold text-terracotta">
                  {account.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{account.name}</p>
                  <p className="truncate text-xs text-muted">{account.email}</p>
                </div>
                <Badge tone={statusTone(account.account_status)}>{account.role_label ?? humanize(account.role)}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Recent admin activity</h2>
            {can(user, 'audit.view') && (
              <Link className="text-sm text-terracotta hover:underline" to="/activity">
                Full log
              </Link>
            )}
          </div>
          {stats.recent_activity.length === 0 ? (
            <p className="text-sm text-muted">No admin actions yet.</p>
          ) : (
            <ul className="space-y-3">
              {stats.recent_activity.map((entry) => (
                <li className="flex gap-3 text-sm" key={entry.id}>
                  <Activity className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" />
                  <div className="min-w-0">
                    <p className="truncate">
                      <span className="font-medium">{entry.actor?.name ?? 'System'}</span>{' '}
                      <span className="text-muted">{humanize(entry.action)}</span>
                    </p>
                    <p className="text-xs text-muted">{formatDate(entry.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: ComponentType<{ className?: string }>
  label: string
  value: number
  hint: string
  tone: string
}) {
  return (
    <Card className="flex items-start gap-4 transition hover:border-forest-green/30">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-control ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
          {value.toLocaleString()}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted">{hint}</p>
      </div>
    </Card>
  )
}
