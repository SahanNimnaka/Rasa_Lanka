import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

export interface AuthFormStatusProps {
  tone: 'error' | 'success' | 'info'
  children: ReactNode
  className?: string
}

/** Inline, screen-reader announced feedback for auth forms. */
export function AuthFormStatus({ children, className, tone }: AuthFormStatusProps) {
  return (
    <div
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={cn(
        'rounded-card border px-4 py-3 text-sm leading-6',
        tone === 'error' && 'border-chilli-red/30 bg-chilli-red/5 text-chilli-red',
        tone === 'success' && 'border-fresh-green/40 bg-fresh-green/10 text-forest-green',
        tone === 'info' && 'border-forest-green/15 bg-sage/60 text-ink',
        className,
      )}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  )
}
