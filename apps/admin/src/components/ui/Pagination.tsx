import { Button } from './Button'
import type { ApiPagination } from '../../types/api'

export function Pagination({
  pagination,
  onPage,
}: {
  pagination: ApiPagination | undefined
  onPage: (page: number) => void
}) {
  if (!pagination || pagination.last_page <= 1) return null

  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted">
      <span>
        Page {pagination.current_page} of {pagination.last_page} · {pagination.total} total
      </span>
      <div className="flex gap-2">
        <Button
          disabled={pagination.current_page <= 1}
          onClick={() => onPage(pagination.current_page - 1)}
          size="sm"
          variant="secondary"
        >
          Previous
        </Button>
        <Button
          disabled={pagination.current_page >= pagination.last_page}
          onClick={() => onPage(pagination.current_page + 1)}
          size="sm"
          variant="secondary"
        >
          Next
        </Button>
      </div>
    </div>
  )
}
