import type { BadgeTone } from '../components/ui/Badge'

export function statusTone(status: string | null | undefined): BadgeTone {
  if (status === 'active' || status === 'published') return 'green'
  if (status === 'suspended' || status === 'archived') return 'red'
  if (status === 'pending_deletion' || status === 'draft') return 'amber'
  return 'slate'
}

export function humanize(value: string | null | undefined): string {
  if (!value) return '—'
  return value.replace(/[._]/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
}
