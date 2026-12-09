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
      className={cn('flex min-h-11 items-center justify-between', className)}
    >
      {onBack ? (
        <Button
          aria-label="Go back"
          className="-ml-2 h-9 gap-1 rounded-full border border-light-border bg-white px-3 shadow-none sm:px-2.5"
          onClick={onBack}
          size="sm"
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          {showBackLabel && <span className="text-sm font-semibold">Back</span>}
        </Button>
      ) : (
        <span aria-hidden="true" className="h-10 w-10" />
      )}
      {action}
    </header>
  )
}
