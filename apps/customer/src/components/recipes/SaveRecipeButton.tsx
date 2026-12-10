import { Heart } from 'lucide-react'
import { cn } from '../../utils/cn'

export interface SaveRecipeButtonProps {
  recipeName: string
  isSaved: boolean
  isPending?: boolean
  onToggle: () => void
  className?: string
  size?: 'sm' | 'md'
}

/** Heart toggle for saving a recipe to the customer's account. */
export function SaveRecipeButton({
  className,
  isPending = false,
  isSaved,
  onToggle,
  recipeName,
  size = 'sm',
}: SaveRecipeButtonProps) {
  return (
    <button
      aria-busy={isPending}
      aria-label={
        isSaved ? `Remove ${recipeName} from saved recipes` : `Save ${recipeName}`
      }
      aria-pressed={isSaved}
      className={cn(
        'flex items-center justify-center rounded-full border border-light-border bg-white/95 text-chilli-red shadow-card transition-transform hover:scale-105 disabled:cursor-wait disabled:opacity-60 disabled:hover:scale-100',
        size === 'sm' ? 'h-8 w-8' : 'h-10 w-10',
        className,
      )}
      disabled={isPending}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
      type="button"
    >
      <Heart
        aria-hidden="true"
        className={cn(isSaved && 'fill-chilli-red')}
        size={size === 'sm' ? 18 : 20}
      />
    </button>
  )
}
