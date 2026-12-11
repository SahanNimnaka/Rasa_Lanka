import { Check, Circle } from 'lucide-react'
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
}

/**
 * Recipe ingredients exactly as the API provides them: source wording and
 * original quantities. Quantities are never scaled.
 */
export function ApiRecipeIngredientList({
  checkedIds,
  ingredients,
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

        const body = (
          <>
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                isChecklist
                  ? isChecked
                    ? 'bg-fresh-green text-white'
                    : 'border border-forest-green/25 text-transparent'
                  : userMatch
                    ? 'bg-fresh-green/15 text-fresh-green'
                    : 'bg-warm-cream text-forest-green/40',
              )}
            >
              {isChecklist || userMatch ? <Check size={14} /> : <Circle size={10} />}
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
            <span className="shrink-0 text-right text-xs font-semibold text-ink">
              {quantity ?? <span className="font-normal text-muted">Amount not given</span>}
            </span>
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
                className="flex w-full items-start gap-3 px-4 py-3 text-left"
                onClick={() => onToggleChecked(ingredient.id)}
                type="button"
              >
                <span className="sr-only">{isChecked ? 'Unmark ' : 'Mark '}</span>
                {body}
              </button>
            ) : (
              <div className="flex items-start gap-3 px-4 py-3">{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
