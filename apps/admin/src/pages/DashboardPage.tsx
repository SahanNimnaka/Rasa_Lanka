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
import { can, formatDate } from '../utils/permissions'
import type { DashboardStats } from '../types/admin'

const STATUS_COLOURS: Record<string, string> = {
  published: 'bg-leaf',
  draft: 'bg-amber',
  unpublished: 'bg-muted',
  archived: 'bg-destructive',
}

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
      <div className="relative overflow-hidden rounded-card bg-gradient-to-br from-curry-brown via-terracotta to-amber p-6 text-white shadow-card">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-white/80">{greeting()},</p>
            <h1 className="text-3xl font-bold">{user?.name ?? 'Admin'}</h1>
            <p className="mt-1 text-white/80">
              {stats.published_recipes} recipes live · {stats.total_customers} customers ·{' '}
              {stats.new_customers_7d} joined this week
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickActions.map(({ to, label, icon: Icon }) => (
              <Link
                className="inline-flex items-center gap-2 rounded-control bg-white/15 px-3 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/25"
                key={to}
                to={to}
              >
                <Icon className="h-4 w-4" /> {label}
              </Link>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
        <div aria-hidden="true" className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/5" />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi icon={Users} label="Customers" tone="text-terracotta bg-terracotta/10" value={stats.total_customers}
          hint={`${stats.active_customers} active · ${stats.suspended_customers} suspended`} />
        <Kpi icon={BookOpen} label="Recipes" tone="text-leaf bg-leaf/10" value={stats.total_recipes}
          hint={`${stats.published_recipes} published · ${stats.draft_recipes} not live`} />
        <Kpi icon={Carrot} label="Ingredients" tone="text-amber bg-amber/10" value={stats.total_ingredients}
          hint={`${stats.active_ingredients} active`} />
        <Kpi icon={ShieldCheck} label="Admins" tone="text-curry-brown bg-curry-brown/10" value={stats.total_admins}
          hint={`${stats.total_categories} recipe categories`} />
        <Kpi icon={UserPlus} label="New this week" tone="text-forest-green bg-forest-green/10" value={stats.new_customers_7d}
          hint="customer sign-ups, last 7 days" />
        <Kpi icon={Bookmark} label="Saved recipes" tone="text-terracotta bg-terracotta/10" value={stats.total_saves}
          hint="saves by all customers" />
        <Kpi icon={Eye} label="Recipe views" tone="text-leaf bg-leaf/10" value={stats.total_recipe_views}
          hint="recorded in customer history" />
        <Kpi icon={FolderTree} label="Categories" tone="text-amber bg-amber/10" value={stats.total_categories}
          hint="recipe groups" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <TrendChart trend={stats.daily_trend} />
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold text-foreground">Recipe status</h2>
          <StatusBar stats={stats} />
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
          <CategoryBars categories={stats.recipes_by_category} />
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
    <Card className="flex items-start gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-control ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-tight text-foreground">{value.toLocaleString()}</p>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="truncate text-xs text-muted">{hint}</p>
      </div>
    </Card>
  )
}

function TrendChart({ trend }: { trend: DashboardStats['daily_trend'] }) {
  const max = Math.max(1, ...trend.map((d) => Math.max(d.signups, d.recipe_views)))
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-foreground">Last 14 days</h2>
        <div className="flex gap-4 text-xs text-muted">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-terracotta" /> Sign-ups
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-leaf" /> Recipe views
          </span>
        </div>
      </div>
      <div className="flex h-48 items-end gap-1.5" role="img" aria-label="Daily sign-ups and recipe views for the last 14 days">
        {trend.map((day) => (
          <div className="group flex h-full flex-1 flex-col items-center justify-end" key={day.date}>
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              <div
                className="w-1/2 rounded-t bg-terracotta/80 transition group-hover:bg-terracotta"
                style={{ height: `${(day.signups / max) * 100}%`, minHeight: day.signups ? 4 : 1 }}
                title={`${day.signups} sign-ups`}
              />
              <div
                className="w-1/2 rounded-t bg-leaf/80 transition group-hover:bg-leaf"
                style={{ height: `${(day.recipe_views / max) * 100}%`, minHeight: day.recipe_views ? 4 : 1 }}
                title={`${day.recipe_views} views`}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 text-[10px] text-muted">
        {trend.map((day, index) => (
          <span className="flex-1 text-center" key={day.date}>
            {index % 2 === 0 ? new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : ''}
          </span>
        ))}
      </div>
    </div>
  )
}

function StatusBar({ stats }: { stats: DashboardStats }) {
  const total = Math.max(1, stats.total_recipes)
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-accent">
        {stats.recipes_by_status.map((row) => (
          <div
            className={STATUS_COLOURS[row.status] ?? 'bg-muted'}
            key={row.status}
            style={{ width: `${(row.count / total) * 100}%` }}
            title={`${row.status}: ${row.count}`}
          />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {stats.recipes_by_status.map((row) => (
          <li className="flex items-center gap-2" key={row.status}>
            <span className={`h-2.5 w-2.5 rounded-sm ${STATUS_COLOURS[row.status] ?? 'bg-muted'}`} />
            <span className="text-muted">{humanize(row.status)}</span>
            <span className="ml-auto font-semibold">{row.count}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function CategoryBars({ categories }: { categories: DashboardStats['recipes_by_category'] }) {
  const max = Math.max(1, ...categories.map((c) => c.count))
  const colours = ['bg-terracotta', 'bg-leaf', 'bg-amber', 'bg-forest-green', 'bg-curry-brown']
  return (
    <ul className="space-y-3">
      {categories.map((category, index) => (
        <li key={category.id}>
          <div className="mb-1 flex justify-between text-sm">
            <span>{category.name}</span>
            <span className="font-semibold">{category.count}</span>
          </div>
          <div className="h-2 rounded-full bg-accent">
            <div
              className={`h-2 rounded-full ${colours[index % colours.length]}`}
              style={{ width: `${(category.count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
