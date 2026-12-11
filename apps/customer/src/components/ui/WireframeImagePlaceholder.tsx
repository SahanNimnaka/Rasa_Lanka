import { UtensilsCrossed } from 'lucide-react'
import { cn } from '../../utils/cn'

export interface WireframeImagePlaceholderProps {
  /** Visible caption. Omit for a quiet, icon-only placeholder. */
  label?: string
  accessibleLabel?: string
  className?: string
  /**
   * Hide the placeholder from assistive technology, e.g. a thumbnail inside
   * a button whose own text already names the recipe.
   */
  decorative?: boolean
}

/**
 * Stand-in for a recipe photo that does not exist yet. One style everywhere:
 * sage background with a utensils mark, matching recipe cards.
 */
export function WireframeImagePlaceholder({
  accessibleLabel,
  className,
  decorative = false,
  label,
}: WireframeImagePlaceholderProps) {
  const a11y = decorative
    ? { 'aria-hidden': true as const }
    : { 'aria-label': accessibleLabel ?? label ?? 'Recipe image', role: 'img' }

  return (
    <div
      {...a11y}
      className={cn(
        'relative flex shrink-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg bg-gradient-to-br from-sage via-[#eef0e4] to-[#f4e6d4] px-2 text-center text-xs font-semibold leading-4 text-forest-green/70',
        className,
      )}
    >
      <UtensilsCrossed
        aria-hidden="true"
        className="text-forest-green/30"
        size={label ? 34 : 26}
        strokeWidth={1.75}
      />
      {label && <span className="px-1">{label}</span>}
    </div>
  )
}
