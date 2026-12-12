import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { activityService } from '../services/management'
import { Card } from '../components/ui/Card'
import { Select } from '../components/ui/Select'
import { Badge } from '../components/ui/Badge'
import { humanize } from '../utils/format'
import { Pagination } from '../components/ui/Pagination'
import { PageHeader } from '../components/ui/PageHeader'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { formatDate } from '../utils/permissions'

const TARGETS = ['', 'user', 'recipe', 'ingredient', 'category', 'role', 'setting', 'recipe_media']

export function ActivityPage() {
  const [targetType, setTargetType] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading, error } = useQuery({
    queryKey: ['activity', targetType, page],
    queryFn: () => activityService.list({ target_type: targetType || undefined, page, per_page: 25 }),
  })

  return (
    <div>
      <PageHeader subtitle="Everything admins have done, newest first" title="Activity log" />
      <Card className="mb-4 max-w-xs">
        <Select
          aria-label="Filter by type"
          onChange={(e) => {
            setTargetType(e.target.value)
            setPage(1)
          }}
          options={TARGETS.map((t) => ({ value: t, label: t ? humanize(t) : 'Everything' }))}
          value={targetType}
        />
      </Card>
      <Card className="overflow-x-auto p-0 sm:p-0">
        {isLoading ? (
          <div className="py-12">
            <LoadingIndicator label="Loading activity..." />
          </div>
        ) : error ? (
          <p className="p-6 text-destructive">Could not load the activity log.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-light-border bg-accent/60 text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((entry) => (
                <tr className="border-b border-light-border align-top last:border-0" key={entry.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{formatDate(entry.created_at)}</td>
                  <td className="px-4 py-3">{entry.actor?.name ?? <span className="text-muted">System / unknown</span>}</td>
                  <td className="px-4 py-3">
                    <Badge tone={entry.action.includes('delete') || entry.action.includes('failed') ? 'red' : 'brand'}>
                      {entry.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {entry.target_type ? `${entry.target_type} #${entry.target_id}` : '—'}
                  </td>
                  <td className="max-w-sm px-4 py-3 text-xs text-muted">
                    {entry.context && Object.keys(entry.context).length > 0 ? (
                      <code className="break-all">{JSON.stringify(entry.context)}</code>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
              {data?.data.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-muted" colSpan={5}>
                    Nothing logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </Card>
      <Pagination onPage={setPage} pagination={data?.pagination} />
    </div>
  )
}
