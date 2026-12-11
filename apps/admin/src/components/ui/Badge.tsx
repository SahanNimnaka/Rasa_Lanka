import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

export type BadgeTone = 'green' | 'red' | 'amber' | 'brand' | 'slate'

const tones: Record<BadgeTone, string> = {
  green: 'bg-success/10 text-success border-success/20',
  red: 'bg-destructive/10 text-destructive border-destructive/20',
  amber: 'bg-warning/10 text-warning border-warning/20',
  brand: 'bg-terracotta/10 text-terracotta border-terracotta/20',
  slate: 'bg-accent text-muted border-light-border',
}

export function Badge({ tone = 'slate', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium',
        tones[tone],
      )}
    >
      {children}
    </span>
  )
}

