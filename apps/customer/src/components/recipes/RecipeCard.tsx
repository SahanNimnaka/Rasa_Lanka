import { Clock, UtensilsCrossed } from 'lucide-react'
import { cn } from '../../utils/cn'
import { Card } from '../ui/Card'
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
    ? 'h-[88px]'
    : 'h-[130px] md:h-[160px] xl:h-[190px]'

  return (
    <div className="group relative w-full">
      <button className="w-full text-left" onClick={onSelect} type="button">
        <Card className="overflow-hidden p-0 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-elevated">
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
              <div
                aria-hidden="true"
                className={cn(
                  'flex w-full items-center justify-center bg-sage text-forest-green/25',
                  mediaHeight,
                )}
              >
                <UtensilsCrossed size={34} />
              </div>
            )}
          </div>
          <div className={cn('p-3', compact && 'min-h-[82px]')}>
            <h3 className="line-clamp-2 font-display text-[0.95rem] font-semibold text-dark-text">
              {name}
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
      </button>

      {onToggleSaved && (
        <SaveRecipeButton
          className="absolute right-3 top-3 z-10"
          isPending={isSavePending}
          isSaved={isSaved}
          onToggle={onToggleSaved}
          recipeName={name}
        />
      )}
    </div>
  )
}
