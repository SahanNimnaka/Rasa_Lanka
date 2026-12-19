import { Clock } from 'lucide-react'
import { cn } from '../../utils/cn'
import { Card } from '../ui/Card'
import { WireframeImagePlaceholder } from '../ui/WireframeImagePlaceholder'
import { SaveRecipeButton } from './SaveRecipeButton'

export interface RecipeCardProps {
  name: string
  image?: string | null
  duration?: string | null
  meta?: string | null
  onSelect: () => void
  isSaved?: boolean
  isSavePending?: boolean
  onToggleSaved?: () => void
  compact?: boolean
}

/**
 * A recipe tile. The heading holds the only link-like button; its ::after
 * stretches over the whole card so the card stays one click target without
 * nesting a heading inside a button. The save button sits above that layer.
 */
export function RecipeCard({
  compact = false,
  duration,
  image,
  isSavePending = false,
  isSaved = false,
  meta,
  name,
  onSelect,
  onToggleSaved,
}: RecipeCardProps) {
  const mediaHeight = compact
    ? 'h-[112px] md:h-[160px]'
    : 'h-[130px] md:h-[160px] xl:h-[190px]'

  return (
    <div className="group relative w-full min-w-0">
      <Card className="relative h-full overflow-hidden p-0 sm:p-0 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-elevated has-[button:focus-visible]:ring-2 has-[button:focus-visible]:ring-forest-green has-[button:focus-visible]:ring-offset-2">
        <div className="relative overflow-hidden">
          {image ? (
            <img
              alt=""
              className={cn(
                'block w-full bg-warm-cream object-cover transition-transform duration-500 group-hover:scale-105',
                mediaHeight,
              )}
              height={140}
              loading="lazy"
              src={image}
              width={340}
            />
          ) : (
            <WireframeImagePlaceholder
              className={cn('w-full rounded-none', mediaHeight)}
              decorative
            />
          )}
        </div>
        <div className={cn('p-3', compact && 'min-h-[82px]')}>
          <h3 className="font-display text-[0.95rem] leading-snug font-semibold text-dark-text">
            <button
              className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
              onClick={onSelect}
              type="button"
            >
              {/* Clamped here: a clamp on the heading ignores its button child. */}
              <span className="line-clamp-2">{name}</span>
            </button>
          </h3>
          {(duration || meta) && (
            <p className="mt-1.5 flex min-w-0 items-center gap-1 text-xs text-muted">
              {meta && <span className="truncate">{meta}</span>}
              {meta && duration && <span aria-hidden="true">·</span>}
              {duration && (
                <>
                  <Clock aria-hidden="true" className="shrink-0" size={13} />
                  <span className="shrink-0">{duration}</span>
                </>
              )}
            </p>
          )}
        </div>
      </Card>

      {onToggleSaved && (
        <SaveRecipeButton
          className="absolute right-2 top-2 z-10"
          isPending={isSavePending}
          isSaved={isSaved}
          onToggle={onToggleSaved}
          recipeName={name}
        />
      )}
    </div>
  )
}
