import { Image as ImageIcon } from 'lucide-react'
import { cn } from '../../utils/cn'

export interface WireframeImagePlaceholderProps {
  label?: string
  accessibleLabel?: string
  className?: string
}

export function WireframeImagePlaceholder({
  accessibleLabel,
  className,
  label = 'Recipe image',
}: WireframeImagePlaceholderProps) {
  return (
    <div
      aria-label={accessibleLabel ?? label}
      className={cn(
        'relative flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border border-light-border bg-warm-cream px-2 text-center text-[11px] font-semibold leading-4 text-secondary-text',
        className,
      )}
      role="img"
    >
      <span
        aria-hidden="true"
        className="mb-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white text-forest-green shadow-none"
      >
        <ImageIcon size={15} strokeWidth={2} />
      </span>
      <span className="px-1">{label}</span>
    </div>
  )
}
