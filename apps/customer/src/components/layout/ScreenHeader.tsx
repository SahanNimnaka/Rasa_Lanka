import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { cn } from '../../utils/cn'
import { Button } from '../ui/Button'

export interface ScreenHeaderProps {
  onBack?: () => void
  action?: ReactNode
  className?: string
  showBackLabel?: boolean
}

export function ScreenHeader({
  action,
  className,
  onBack,
  showBackLabel = false,
}: ScreenHeaderProps) {
  return (
    <header
      // Mobile screens leave room for the phone status bar; desktop doesn't need it.
      className={cn('flex min-h-11 items-center justify-between pt-4', className, 'md:pt-0')}
    >
      {onBack ? (
        <Button
          aria-label="Go back"
          className="-ml-2 h-11 min-w-11 gap-1 rounded-full border border-light-border bg-white px-3 shadow-none sm:px-2.5 md:ml-0 md:px-4"
          onClick={onBack}
          size="sm"
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          <span className={cn('text-sm font-semibold', !showBackLabel && 'hidden md:inline')}>
            Back
          </span>
        </Button>
      ) : (
        <span aria-hidden="true" className="h-10 w-10" />
      )}
      {action}
    </header>
  )
}
