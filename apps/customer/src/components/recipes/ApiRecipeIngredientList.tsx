import { Check, ChevronRight } from 'lucide-react'
import { IngredientThumb } from '../ingredients/IngredientThumb'
import { Card } from '../ui/Card'
import type { RecipeIngredientViewModel } from '../../services/mappers/recipeMappers'
import {
  displayValue,
  findUserIngredient,
  originalQuantityLabel,
} from '../../utils/cookingRecipe'
import { cn } from '../../utils/cn'

export interface UserIngredientQuantity {
  id: string
  name: string
  quantity: string
  unit: string
}

export interface ApiRecipeIngredientListProps {
  ingredients: RecipeIngredientViewModel[]
  /** The customer's own ingredients from the cooking flow. */
  userIngredients?: UserIngredientQuantity[]
  /** Enables a tickable checklist (cooking mode). */
  checkedIds?: ReadonlySet<string>
  onToggleChecked?: (ingredientId: string) => void
  /** Opens the ingredient's detail (not used in checklist mode). */
  onSelectIngredient?: (ingredient: RecipeIngredientViewModel) => void
}

/**
 * Recipe ingredients exactly as the API provides them: source wording and
 * original quantities. Quantities are never scaled.
 */
export function ApiRecipeIngredientList({
  checkedIds,
  ingredients,
  onSelectIngredient,
  onToggleChecked,
  userIngredients = [],
}: ApiRecipeIngredientListProps) {
  if (ingredients.length === 0) {
    return (
      <Card className="text-sm text-muted">
        No ingredients are listed for this recipe.
      </Card>
    )
  }

  const isChecklist = checkedIds !== undefined && onToggleChecked !== undefined
  // Photo slots appear once an admin has added at least one ingredient photo.
  const showPhotos = ingredients.some((line) => line.ingredientImageUrl)

  return (
    <ul aria-label="Recipe ingredients" className="overflow-hidden rounded-card border border-light-border bg-white shadow-card">
      {ingredients.map((ingredient, index) => {
        const quantity = originalQuantityLabel(ingredient)
        const userMatch = findUserIngredient(ingredient, userIngredients)
        const canonical =
          ingredient.ingredientName &&
          ingredient.ingredientName.toLowerCase() !== ingredient.name.toLowerCase()
            ? ingredient.ingredientName
            : null
        const notes = [
          displayValue(ingredient.preparationNote),
          displayValue(ingredient.requiredLabel),
        ].filter((value): value is string => value !== null)
        const isChecked = checkedIds?.has(ingredient.id) ?? false
        const canOpen = !isChecklist && onSelectIngredient !== undefined

        const body = (
          <>
            <span className="relative shrink-0">
              <IngredientThumb
                className={cn(isChecked && 'opacity-50 grayscale')}
                names={[ingredient.name, ingredient.ingredientName]}
              />
              {(isChecklist || userMatch) && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-white',
                    isChecklist
                      ? isChecked
                        ? 'bg-fresh-green text-white'
                        : 'border border-forest-green/30 bg-white text-transparent'
                      : 'bg-fresh-green text-white',
                  )}
                >
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </span>
            {showPhotos && (
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-warm-cream text-sm font-bold text-forest-green/50"
              >
                {ingredient.ingredientImageUrl ? (
                  <img alt="" className="h-full w-full object-cover" loading="lazy" src={ingredient.ingredientImageUrl} />
                ) : (
                  (ingredient.ingredientName ?? ingredient.name).charAt(0).toUpperCase()
                )}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  'block text-sm font-semibold text-ink',
                  isChecked && 'text-muted line-through',
                )}
              >
                {ingredient.name}
              </span>
              {canonical && (
                <span className="block text-[11px] text-muted">Catalogue: {canonical}</span>
              )}
              {notes.length > 0 && (
                <span className="block text-[11px] text-muted">{notes.join(' · ')}</span>
              )}
              {userMatch && (
                <span className="block text-[11px] font-semibold text-forest-green">
                  You have: {`${userMatch.quantity} ${userMatch.unit}`.trim()}
                </span>
              )}
            </span>
            <span className="max-w-[40%] shrink-0 text-right text-xs font-semibold text-ink">
              {quantity ?? <span className="font-normal text-muted">Amount not given</span>}
            </span>
            {canOpen && (
              <ChevronRight aria-hidden="true" className="-mr-1 shrink-0 self-center text-terracotta/70" size={16} />
            )}
          </>
        )

        return (
          <li
            className={cn(index > 0 && 'border-t border-light-border')}
            key={ingredient.id}
          >
            {isChecklist ? (
              <button
                aria-pressed={isChecked}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-warm-cream/60"
                onClick={() => onToggleChecked(ingredient.id)}
                type="button"
              >
                <span className="sr-only">{isChecked ? 'Unmark ' : 'Mark '}</span>
                {body}
              </button>
            ) : onSelectIngredient ? (
              <button
                aria-haspopup="dialog"
                aria-label={`Details for ${ingredient.name}, ${quantity ?? 'amount not given'}`}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-warm-cream/60"
                onClick={() => onSelectIngredient(ingredient)}
                type="button"
              >
                {body}
              </button>
            ) : (
              <div className="flex items-center gap-3 px-4 py-3">{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
