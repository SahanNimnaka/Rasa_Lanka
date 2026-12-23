import { useMemo, useState, type ComponentType, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bookmark,
  Download,
  Eye,
  Printer,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import { reportService } from '../services/management'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { AreaChart } from '../components/charts/AreaChart'
import { DonutChart } from '../components/charts/DonutChart'
import { BarList } from '../components/charts/BarList'
import { ColumnChart } from '../components/charts/ColumnChart'
import { downloadCsv } from '../utils/csv'
import { humanize } from '../utils/format'
import { cn } from '../utils/cn'
import type { ReportData } from '../types/management'

const PRESETS = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '12 months' },
]

function isoDay(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

function daysAgo(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return isoDay(date)
}

export function ReportsPage() {
  const [range, setRange] = useState(() => ({ from: daysAgo(29), to: isoDay(new Date()) }))
  const [preset, setPreset] = useState<number | null>(30)

  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ['report', range],
    queryFn: () => reportService.get(range),
  })

  const choosePreset = (days: number) => {
    setPreset(days)
    setRange({ from: daysAgo(days - 1), to: isoDay(new Date()) })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Reports</h1>
          <p className="mt-0.5 text-sm text-muted">How customers use RasaLanka, counted from real activity</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-control border border-light-border bg-white">
            {PRESETS.map((p) => (
              <button
                className={cn(
                  'px-3 py-2 text-sm font-medium transition',
                  preset === p.days ? 'bg-terracotta text-white' : 'text-muted hover:bg-accent',
                )}
                key={p.days}
                onClick={() => choosePreset(p.days)}
                type="button"
              >
                {p.label}
              </button>
            ))}
          </div>
          <input
            aria-label="From date"
            className="h-10 rounded-control border border-light-border px-2 text-sm"
            max={range.to}
            onChange={(e) => {
              setPreset(null)
              setRange({ ...range, from: e.target.value })
            }}
            type="date"
            value={range.from}
          />
          <span className="text-muted">to</span>
          <input
            aria-label="To date"
            className="h-10 rounded-control border border-light-border px-2 text-sm"
            min={range.from}
            onChange={(e) => {
              setPreset(null)
              setRange({ ...range, to: e.target.value })
            }}
            type="date"
            value={range.to}
          />
          <Button disabled={!data} onClick={() => window.print()} size="sm" variant="secondary">
            <Printer className="h-4 w-4" /> Print / PDF
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16">
          <LoadingIndicator label="Building report..." />
        </div>
      ) : error || !data ? (
        <Card className="py-10 text-center text-destructive">Could not build the report for these dates.</Card>
      ) : (
        <ReportBody data={data} refreshing={isFetching} />
      )}
    </div>
  )
}

function ReportBody({ data, refreshing }: { data: ReportData; refreshing: boolean }) {
  const periodLabel = `${new Date(`${data.range.from}T00:00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })} – ${new Date(`${data.range.to}T00:00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })}`
  const stamp = `${data.range.from}_to_${data.range.to}`

  const exports = useMemo(
    () => ({
      daily: () => downloadCsv(`rasalanka-daily-${stamp}.csv`, data.daily),
      viewed: () => downloadCsv(`rasalanka-most-viewed-${stamp}.csv`, data.top_viewed_recipes),
      saved: () => downloadCsv(`rasalanka-most-saved-${stamp}.csv`, data.top_saved_recipes),
      summary: () =>
        downloadCsv(`rasalanka-summary-${stamp}.csv`, [
          { metric: 'New customers', value: data.totals.signups, previous_period: data.previous.signups },
          { metric: 'Recipe views', value: data.totals.recipe_views, previous_period: data.previous.recipe_views },
          { metric: 'Recipes saved', value: data.totals.saves, previous_period: data.previous.saves },
          { metric: 'Active customers', value: data.totals.active_customers, previous_period: '' },
          { metric: 'Admin actions', value: data.totals.admin_actions, previous_period: data.previous.admin_actions },
          { metric: 'Recipes added', value: data.totals.recipes_added, previous_period: '' },
        ]),
    }),
    [data, stamp],
  )

  return (
    <div className={cn('space-y-6 transition-opacity', refreshing && 'opacity-60')}>
      <div className="rounded-card border border-l-4 border-light-border border-l-forest-green bg-white p-5 shadow-card">
        <p className="text-sm text-muted">Report period</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">{periodLabel}</h2>
          <button
            className="inline-flex items-center gap-2 rounded-control border border-light-border bg-white px-3 py-2 text-sm font-medium text-foreground hover:bg-accent print:hidden"
            onClick={exports.summary}
            type="button"
          >
            <Download className="h-4 w-4" /> Summary CSV
          </button>
        </div>
        <p className="text-sm text-muted">{data.range.days} days · compared with the {data.range.days} days before</p>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Metric colour="bg-terracotta/10 text-terracotta" current={data.totals.signups} icon={UserPlus} label="New customers" previous={data.previous.signups} />
        <Metric colour="bg-leaf/10 text-leaf" current={data.totals.recipe_views} icon={Eye} label="Recipe views" previous={data.previous.recipe_views} />
        <Metric colour="bg-amber/15 text-[#9a6a00]" current={data.totals.saves} icon={Bookmark} label="Recipes saved" previous={data.previous.saves} />
        <Metric colour="bg-curry-brown/10 text-curry-brown" current={data.totals.active_customers} icon={UserCheck} label="Active customers" />
      </div>

      <Panel
        action={<CsvButton onClick={exports.daily} />}
        subtitle="Daily totals across the period"
        title="Activity over time"
      >
        <AreaChart
          data={data.daily}
          series={[
            { key: 'recipe_views', label: 'Recipe views', colour: '#2F7A3E' },
            { key: 'saves', label: 'Saves', colour: '#E8A317' },
            { key: 'signups', label: 'New customers', colour: '#B9442B' },
          ]}
        />
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel action={<CsvButton onClick={exports.viewed} />} title="Most viewed recipes">
          <BarList data={data.top_viewed_recipes.map((r) => ({ name: r.title, count: r.count, hint: r.category }))} emptyText="No recipe views in this period." />
        </Panel>
        <Panel action={<CsvButton onClick={exports.saved} />} title="Most saved recipes">
          <BarList data={data.top_saved_recipes.map((r) => ({ name: r.title, count: r.count, hint: r.category }))} emptyText="No recipes saved in this period." />
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel subtitle="Views in this period" title="Interest by category">
          <ColumnChart data={data.views_by_category} />
        </Panel>
        <Panel subtitle="All accounts today" title="Users by role">
          <DonutChart centreLabel="accounts" data={data.users_by_role} />
        </Panel>
        <Panel subtitle="All accounts today" title="Account status">
          <DonutChart centreLabel="accounts" data={data.users_by_status} />
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel subtitle="Whole catalogue" title="Recipes by category">
          <ColumnChart data={data.recipes_by_category} />
        </Panel>
        <Panel subtitle="Whole catalogue" title="Recipe status">
          <DonutChart centreLabel="recipes" data={data.recipes_by_status} />
        </Panel>
        <Panel subtitle="Ingredients used in the most recipes" title="Top ingredients">
          <BarList data={data.top_ingredients} emptyText="No ingredients are linked to recipes yet." />
        </Panel>
      </div>

      <Panel subtitle={`${data.totals.admin_actions} admin actions in this period`} title="Admin work">
        <BarList colourful={false} data={data.admin_actions_by_type.map((a) => ({ name: humanize(a.name), count: a.count }))} emptyText="No admin actions in this period." />
      </Panel>
    </div>
  )
}

function Panel({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="break-inside-avoid">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  )
}

function CsvButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="inline-flex items-center gap-1 rounded-control border border-light-border px-2 py-1 text-xs font-medium text-muted hover:bg-accent hover:text-foreground print:hidden"
      onClick={onClick}
      type="button"
    >
      <Download className="h-3.5 w-3.5" /> CSV
    </button>
  )
}

function Metric({
  label,
  current,
  previous,
  icon: Icon,
  colour,
}: {
  label: string
  current: number
  previous?: number
  icon: ComponentType<{ className?: string }>
  colour: string
}) {
  const change = previous === undefined ? null : previous === 0 ? (current > 0 ? null : 0) : Math.round(((current - previous) / previous) * 100)
  return (
    <div className="flex items-start gap-4 rounded-card border border-light-border bg-white p-5 shadow-card">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-control ${colour}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">{current.toLocaleString()}</p>
        {previous !== undefined && (
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            {change === null ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-1.5 py-0.5 font-medium">
                <Activity className="h-3 w-3" /> New this period
              </span>
            ) : change >= 0 ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-success/10 px-1.5 py-0.5 font-medium text-success">
                <ArrowUpRight className="h-3 w-3" /> {change}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-destructive/10 px-1.5 py-0.5 font-medium text-destructive">
                <ArrowDownRight className="h-3 w-3" /> {Math.abs(change)}%
              </span>
            )}
            {change !== null && <span>vs previous ({previous.toLocaleString()})</span>}
          </p>
        )}
      </div>
    </div>
  )
}
