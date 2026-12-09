import { useQuery } from '@tanstack/react-query'
import { dashboardService } from '../services'
import { StatsCard } from '../components/StatsCard'
import { Card } from '../components/ui/Card'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'

export function DashboardPage() {
  const {
    data: stats,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: dashboardService.getStats,
  })

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading dashboard..." />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Failed to load dashboard statistics.</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted">Operational overview</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Customers"
          value={stats?.total_customers ?? 0}
        />
        <StatsCard
          title="Active Customers"
          value={stats?.active_customers ?? 0}
          change="+12%"
          changePositive
        />
        <StatsCard
          title="Suspended Customers"
          value={stats?.suspended_customers ?? 0}
          change="-3%"
          changePositive={false}
        />
        <StatsCard
          title="Total Recipes"
          value={stats?.total_recipes ?? 0}
        />
        <StatsCard
          title="Published Recipes"
          value={stats?.published_recipes ?? 0}
          change="+5%"
          changePositive
        />
        <StatsCard
          title="Draft Recipes"
          value={stats?.draft_recipes ?? 0}
          change="+2%"
          changePositive={false}
        />
        <StatsCard
          title="Total Ingredients"
          value={stats?.total_ingredients ?? 0}
        />
      </div>

      <Card>
        <h2 className="text-lg font-bold text-foreground mb-4">Recent Activity</h2>
        <p className="text-muted text-sm">
          Recent administrative activities will appear here. Visit the
          Customers section to view account management actions.
        </p>
      </Card>
    </div>
  )
}
