import { ChefHat, CircleCheck, Scale, Sparkles, Sprout } from 'lucide-react'
import { useIngredient, useRecipes } from '../../hooks/queries'
import type { RecipeIngredientViewModel } from '../../services/mappers/recipeMappers'
import { parseApiId } from '../../services/queries/queryKeys'
import { displayValue, originalQuantityLabel } from '../../utils/cookingRecipe'
import { ingredientImageFor } from '../../utils/ingredientImages'
import { recipeDurationLabel, recipeImageForName } from '../../utils/recipePresentation'
import { BottomSheet } from '../ui/BottomSheet'
import { WireframeImagePlaceholder } from '../ui/WireframeImagePlaceholder'
import { NutritionPanel } from './NutritionPanel'
import type { UserIngredientQuantity } from './ApiRecipeIngredientList'

const OTHER_RECIPES_LIMIT = 8

export interface IngredientDetailSheetProps {
  ingredient: RecipeIngredientViewModel | null
  /** The recipe being viewed, left out of "other recipes". */
  currentRecipeId: string
  userMatch?: UserIngredientQuantity
  onClose: () => void
  onOpenRecipe: (recipeId: string) => void
}

/**
 * Detail for one recipe ingredient. Everything shown comes from the API:
 * the source wording and amount, the catalogue description (when one has
 * been written) and other published recipes linked to the same catalogue
 * ingredient. Nothing is invented: missing data is simply not shown.
 */
export function IngredientDetailSheet({
  currentRecipeId,
  ingredient,
  onClose,
  onOpenRecipe,
  userMatch,
}: IngredientDetailSheetProps) {
  const catalogueId = parseApiId(ingredient?.ingredientId ?? null)
  const catalogue = useIngredient(catalogueId ?? '')
  const others = useRecipes(
    { ingredient: catalogueId ?? undefined, per_page: OTHER_RECIPES_LIMIT + 1 },
    { enabled: catalogueId !== null },
  )

  if (!ingredient) {
    return null
  }

  const image = ingredientImageFor(ingredient.name, ingredient.ingredientName)
  const amount = originalQuantityLabel(ingredient)
  const preparation = displayValue(ingredient.preparationNote)
  const required = displayValue(ingredient.requiredLabel)
  const isOptional = required?.toLowerCase().includes('optional') ?? false
  const catalogueName =
    ingredient.ingredientName &&
    ingredient.ingredientName.toLowerCase() !== ingredient.name.toLowerCase()
      ? ingredient.ingredientName
      : null
  const description =
    displayValue(ingredient.ingredientDescription) ??
    (catalogueId !== null ? displayValue(catalogue.data?.description) : null)
  const otherRecipes = (others.data?.data ?? [])
    .filter((recipe) => recipe.id !== currentRecipeId)
    .slice(0, OTHER_RECIPES_LIMIT)
  const linkName = ingredient.ingredientName ?? ingredient.name

  return (
    <BottomSheet hideTitle onClose={onClose} open title={ingredient.name}>
      <div className="relative">
        {image ? (
          <img
            alt={`${ingredient.name}, representative photo`}
            className="h-52 w-full object-cover sm:rounded-t-[28px]"
            src={image}
          />
        ) : (
          <div className="flex h-36 items-center justify-center bg-sage sm:rounded-t-[28px]">
            <Sprout aria-hidden="true" className="text-forest-green/40" size={48} strokeWidth={1.6} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-warm-cream to-transparent" />
      </div>

      <div className="px-5">
        <p aria-hidden="true" className="-mt-2 font-display text-[1.6rem] leading-tight font-semibold text-ink">
          {ingredient.name}
        </p>
        {catalogueName && (
          <p className="mt-1 text-sm text-muted">Also known in our catalogue as {catalogueName}</p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {required && (
            <span
              className={
                isOptional
                  ? 'rounded-full border border-light-border bg-white px-3 py-1 text-xs font-semibold text-muted'
                  : 'rounded-full bg-terracotta/10 px-3 py-1 text-xs font-semibold text-terracotta'
              }
            >
              {required}
            </span>
          )}
          {userMatch && (
            <span className="flex items-center gap-1 rounded-full bg-fresh-green/15 px-3 py-1 text-xs font-semibold text-forest-green">
              <CircleCheck aria-hidden="true" size={13} />
              You have {`${userMatch.quantity} ${userMatch.unit}`.trim()}
            </span>
          )}
        </div>

{description && (
          <section aria-label={`About ${linkName}`} className="mt-5">
            <h3 className="flex items-center gap-1.5 font-display text-base font-semibold">
              <Sparkles aria-hidden="true" className="text-spice-orange" size={16} />
              About {linkName}
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-ink/85">{description}</p>
          </section>
        )}

        {ingredient.ingredientNutrition && <NutritionPanel nutrition={ingredient.ingredientNutrition} />}

        <dl className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-card border border-light-border bg-white p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
              <Scale aria-hidden="true" size={13} />
              Amount
            </dt>
            <dd className="mt-1 font-display text-base font-semibold text-ink">
              {amount ?? 'Not given'}
            </dd>
          </div>
          <div className="rounded-card border border-light-border bg-white p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
              <ChefHat aria-hidden="true" size={13} />
              Preparation
            </dt>
            <dd className="mt-1 font-display text-base font-semibold text-ink">
              {preparation ?? 'As it comes'}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-[11px] leading-4 text-muted">
          Amounts are shown as written in the original recipe.
        </p>

        {catalogueId !== null && (
          <section aria-labelledby="ingredient-other-recipes" className="mt-6">
            <h3 className="font-display text-base font-semibold" id="ingredient-other-recipes">
              More recipes with {linkName}
            </h3>
            {others.isPending || others.isPlaceholderData ? (
              <p className="mt-2 text-xs text-muted">Finding recipes…</p>
            ) : others.isError ? (
              <p className="mt-2 text-xs text-muted">Other recipes could not be loaded.</p>
            ) : otherRecipes.length === 0 ? (
              <p className="mt-2 text-xs text-muted">
                No other published recipes use it yet.
              </p>
            ) : (
              <ul className="-mx-5 mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                {otherRecipes.map((recipe) => {
                  const photo = recipeImageForName(recipe.name)
                  const duration = recipeDurationLabel(recipe.durationMinutes)
                  return (
                    <li className="w-36 shrink-0 snap-start" key={recipe.id}>
                      <button
                        className="w-full text-left"
                        onClick={() => onOpenRecipe(recipe.id)}
                        type="button"
                      >
                        {photo ? (
                          <img
                            alt=""
                            className="h-24 w-full rounded-xl object-cover"
                            loading="lazy"
                            src={photo}
                          />
                        ) : (
                          <WireframeImagePlaceholder className="h-24 w-full rounded-xl" decorative />
                        )}
                        <span className="mt-1.5 line-clamp-2 text-xs leading-snug font-semibold text-ink">
                          {recipe.name}
                        </span>
                        {duration && <span className="text-[11px] text-muted">{duration}</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </BottomSheet>
  )
}
