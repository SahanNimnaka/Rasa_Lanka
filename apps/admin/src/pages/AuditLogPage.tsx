import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { auditService } from '../services'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'

export function AuditLogPage() {
  const [actionFilter, setActionFilter] = useState('')
  const [actorFilter, setActorFilter] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['auditLogs', actionFilter, actorFilter],
    queryFn: () =>
      auditService.list({
        action: actionFilter || undefined,
        actor_id: actorFilter ? Number(actorFilter) : undefined,
      }),
  })

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading audit log..." />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Failed to load audit log.</p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </Card>
    )
  }

  const logs = data?.data ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Audit log</h1>
        <p className="mt-0.5 text-sm text-muted">
          Administrative actions performed on the system.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end sm:gap-4">
        <div className="relative w-full sm:w-96">
          <Input
            label="Filter by action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="e.g. setting.update, ingredient.create"
          />
        </div>
        <div className="relative w-full sm:w-80">
          <Input
            label="Filter by actor ID"
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            placeholder="Actor ID..."
          />
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border">
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Time
                </th>
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Actor
                </th>
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Action
                </th>
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Target
                </th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-light-border hover:bg-accent/50 transition-colors"
                >
                  <td className="py-4 text-sm text-muted">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="py-4 text-sm">
                    {log.actor ? (
                      <>
                        <span className="font-medium text-foreground">
                          {log.actor.name}
                        </span>
                        <br />
                        <span className="text-xs text-muted">
                          {log.actor.email}
                        </span>
                      </>
                    ) : (
                      <span className="text-muted">System</span>
                    )}
                  </td>
                  <td className="py-4 text-sm text-terracotta font-medium">
                    {log.action}
                  </td>
                  <td className="py-4 text-sm text-muted">
                    {log.target_type} #{log.target_id}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted">
                    No audit log entries found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
