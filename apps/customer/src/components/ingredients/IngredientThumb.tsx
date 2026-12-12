import { Sprout } from 'lucide-react'
import { ingredientImageFor } from '../../utils/ingredientImages'
import { cn } from '../../utils/cn'

export interface IngredientThumbProps {
  /** Ingredient wording; the first name with a matching photo is used. */
  names: Array<string | null | undefined>
  /** Catalogue photo uploaded by an admin; wins over the built-in photos. */
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZES = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-24 w-24',
} as const

/**
 * A small round photo of an ingredient, shown before its name. Decorative:
 * the name next to it already says what it is. Ingredients without a
 * suitable photo get a neutral sprout mark.
 */
export function IngredientThumb({ className, names, size = 'md', src }: IngredientThumbProps) {
  const image = src || ingredientImageFor(...names)

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-sage ring-2 ring-white shadow-card',
        SIZES[size],
        className,
      )}
    >
      {image ? (
        <img alt="" className="h-full w-full object-cover" decoding="async" loading="lazy" src={image} />
      ) : (
        <Sprout className="text-forest-green/45" size={size === 'lg' ? 34 : 18} strokeWidth={1.8} />
      )}
    </span>
  )
}
