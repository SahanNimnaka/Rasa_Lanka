import { useState, type ReactNode } from 'react'
import { Clock, Heart, Users } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { ApiRecipeIngredientList } from '../../components/recipes/ApiRecipeIngredientList'
import { RecipeDataQualityPanel } from '../../components/recipes/RecipeDataQualityPanel'
import { RecipeSourceList } from '../../components/recipes/RecipeSourceList'
import { RecipeTabs } from '../../components/recipes/RecipeTabs'
import { VideoUnavailable } from '../../components/recipes/VideoUnavailable'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import { WireframeImagePlaceholder } from '../../components/ui/WireframeImagePlaceholder'
import { useCookingFlow } from '../../context/cookingFlowStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { useRecipe, useToggleSavedRecipe } from '../../hooks/queries'
import type {
  RecipeDetailViewModel,
  RecipeIngredientViewModel,
  RecipeInstructionViewModel,
  RecipeMethodSummaryViewModel,
} from '../../services/mappers/recipeMappers'
import { parseApiId } from '../../services/queries/queryKeys'
import type { RecipeTab } from '../../types/recipe'
import { cn } from '../../utils/cn'
import { collectUserQuantities } from '../../utils/cookingRecipe'

interface RecipeDetailsRouteState {
  servings?: number
  tab?: RecipeTab
}

type InstructionViewModel =
  RecipeInstructionViewModel | RecipeMethodSummaryViewModel

type UserQuantities = Map<string, { quantity: string; unit: string }>

function displayValue(value: string | null): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function minuteLabel(minutes: number | null): string {
  return typeof minutes === 'number' && Number.isFinite(minutes)
    ? `${minutes} min`
    : 'Not provided'
}

function normalizedName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function ingredientName(ingredient: RecipeIngredientViewModel): string {
  return (
    displayValue(ingredient.ingredient?.name ?? null) ??
    displayValue(ingredient.originalIngredientName) ??
    'Unnamed ingredient'
  )
}

function compactQuantity(
  ingredient: RecipeIngredientViewModel,
  userQuantities: UserQuantities,
): string {
  const match = userQuantities.get(normalizedName(ingredientName(ingredient)))
  if (match) {
    return `${match.quantity} ${match.unit}`.trim()
  }
  const quantity = displayValue(ingredient.originalQuantityText)
  const unit = displayValue(ingredient.originalUnit)
  return [quantity, unit].filter(Boolean).join(' ') || 'Quantity not provided'
}

function IngredientGroup({
  items,
  title,
  userQuantities,
}: {
  items: RecipeIngredientViewModel[]
  title: string
  userQuantities: UserQuantities
}) {
  return (
    <section className="mt-7">
      <h2 className="font-display text-base font-semibold text-forest-green">
        {title}
      </h2>
      <div className="mt-3 overflow-hidden rounded-card border border-light-border bg-white shadow-card">
        {items.length === 0 ? (
          <p className="px-4 py-3 text-xs text-muted">None listed.</p>
        ) : (
          items.map((ingredient, index) => (
            <div
              className={cn(
                'flex min-h-11 items-center justify-between gap-3 px-4 py-2 text-sm',
                index > 0 && 'border-t border-light-border',
              )}
              key={`${ingredient.id}-${ingredientName(ingredient)}`}
            >
              <span className="min-w-0 truncate font-semibold text-ink">
                {ingredientName(ingredient)}
              </span>
              <span className="shrink-0 text-xs text-muted">
                Qty {compactQuantity(ingredient, userQuantities)}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  )
}

function summaryParts(instruction: InstructionViewModel) {
  return [
    {
      label: 'Method paragraph',
      value: displayValue(instruction.cookingMethodParagraph),
    },
    {
      label: 'Ordered steps',
      value: displayValue(instruction.cookingStepsOrdered),
    },
    {
      label: 'Summary',
      value: displayValue(instruction.instructionText),
    },
  ].filter(
    (part): part is { label: string; value: string } => part.value !== null,
  )
}

function instructionText(instruction: RecipeInstructionViewModel): string {
  return (
    displayValue(instruction.instructionText) ??
    displayValue(instruction.cookingStepsOrdered) ??
    displayValue(instruction.cookingMethodParagraph) ??
    'No instruction text is provided.'
  )
}

function RecipeInstructions({ recipe }: { recipe: RecipeDetailViewModel }) {
  const summary = recipe.methodSummary

  return (
    <div className="grid gap-5">
      <section aria-labelledby="method-summary-title">
        <h2
          className="font-display text-base font-semibold text-forest-green"
          id="method-summary-title"
        >
          Cooking method summary
        </h2>
        {summary && summaryParts(summary).length > 0 ? (
          <Card className="mt-3 rounded-card p-4">
            {summaryParts(summary).map((part) => (
              <p className="mt-1 text-xs leading-5 text-muted" key={part.label}>
                <span className="font-bold text-ink">{part.label}:</span>{' '}
                {part.value}
              </p>
            ))}
          </Card>
        ) : (
          <p className="mt-2 text-sm text-muted">
            No cooking method summary is provided.
          </p>
        )}
      </section>

      <section aria-labelledby="numbered-instructions-title">
        <h2
          className="font-display text-base font-semibold text-forest-green"
          id="numbered-instructions-title"
        >
          Instructions
        </h2>
        {recipe.instructions.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            No numbered instructions are provided.
          </p>
        ) : (
          <ol className="mt-3 grid gap-4">
            {recipe.instructions.map((step) => (
              <li
                className="flex gap-3"
                key={`${step.id}-${step.stepNumber}-${instructionText(step)}`}
              >
                <span className="text-sm font-bold text-terracotta">
                  {String(step.stepNumber).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    Step {step.stepNumber}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    {instructionText(step)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

interface StateCardProps {
  message: string
  onBack: () => void
  title: string
  action?: ReactNode
}

function StateCard({ action, message, onBack, title }: StateCardProps) {
  return (
    <MobileScreen aria-labelledby="recipe-details-title">
      <ScreenHeader onBack={onBack} />
      <Card className="mt-8 text-center">
        <h1
          className="font-display text-xl font-semibold"
          id="recipe-details-title"
        >
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
        {action}
      </Card>
    </MobileScreen>
  )
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="mt-0.5 text-muted">{value ?? 'Not provided'}</dd>
    </div>
  )
}

export function RecipeDetailsScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { recipeId } = useParams()
  const goBack = useNavigateBack('/recipes/recommendations')
  const flow = useCookingFlow()
  const toggleSavedRecipe = useToggleSavedRecipe()

  const routeState = location.state as RecipeDetailsRouteState | null
  const [activeTab, setActiveTab] = useState<RecipeTab>(
    routeState?.tab ?? 'ingredients',
  )

  const hasValidId = parseApiId(recipeId) !== null
  const recipeQuery = useRecipe(recipeId)
  const retry = () => void recipeQuery.refetch()

  if (!hasValidId) {
    return (
      <StateCard
        message="This recipe link does not contain a valid numeric recipe ID."
        onBack={goBack}
        title="Invalid recipe ID."
      />
    )
  }

  if (recipeQuery.isPending) {
    return (
      <StateCard
        action={
          <div className="mt-5">
            <LoadingIndicator label="Loading recipe..." />
          </div>
        }
        message="Fetching the recipe from the Laravel API."
        onBack={goBack}
        title="Loading recipe..."
      />
    )
  }

  if (recipeQuery.isError) {
    const isNotFound =
      recipeQuery.error.status === 404 || recipeQuery.error.code === 'NOT_FOUND'

    return (
      <StateCard
        action={
          isNotFound ? undefined : (
            <Button className="mt-4" onClick={retry} size="sm">
              Try again
            </Button>
          )
        }
        message={
          recipeQuery.error.message ||
          (isNotFound
            ? 'The requested recipe does not exist.'
            : 'The recipe service is temporarily unavailable.')
        }
        onBack={goBack}
        title={isNotFound ? 'Recipe not found.' : 'Recipe could not be loaded.'}
      />
    )
  }

  const recipe = recipeQuery.data
  if (!recipe) {
    return (
      <StateCard
        action={
          <Button className="mt-4" onClick={retry} size="sm">
            Try again
          </Button>
        }
        message="The recipe service returned no recipe data."
        onBack={goBack}
        title="Recipe could not be loaded."
      />
    )
  }

  const servings = flow.ingredients.length
    ? flow.servings
    : (routeState?.servings ?? flow.servings)
  const isFavorite = flow.favoriteRecipeIds.includes(recipe.id)
  const userQuantities = collectUserQuantities(flow.ingredients)
  const availableIngredients = recipe.recipeIngredients.filter((ingredient) =>
    userQuantities.has(normalizedName(ingredientName(ingredient))),
  )
  const missingIngredients = recipe.recipeIngredients.filter(
    (ingredient) =>
      !userQuantities.has(normalizedName(ingredientName(ingredient))),
  )

  function handleStartCooking() {
    flow.setServings(servings)
    flow.selectRecipe(recipe.id)
    navigate(`/cooking/${recipe.id}`, {
      state: { recipeId: recipe.id, servings },
    })
  }

  return (
    <MobileScreen aria-labelledby="recipe-details-title" className="pb-12">
      <ScreenHeader onBack={goBack} />

      <div className="relative mt-2 overflow-hidden rounded-card">
        <WireframeImagePlaceholder
          accessibleLabel={`No image is provided for ${recipe.name}`}
          className="h-[196px] w-full rounded-card border-0"
          label="Image not provided"
        />
        <button
          aria-label={
            isFavorite
              ? `Remove ${recipe.name} from favourites`
              : `Add ${recipe.name} to favourites`
          }
          aria-pressed={isFavorite}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-white text-chilli-red shadow-card"
          onClick={() => void toggleSavedRecipe(recipe.id)}
          type="button"
        >
          <Heart
            aria-hidden="true"
            className={cn(isFavorite && 'fill-chilli-red')}
            size={20}
          />
        </button>
      </div>

      <section className="mt-6">
        <h1
          className="font-display text-[2rem] leading-tight font-semibold"
          id="recipe-details-title"
        >
          {recipe.name}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <Clock aria-hidden="true" size={15} />
            <span>{minuteLabel(recipe.totalTimeMinutes)} total</span>
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-ink">
            <Users aria-hidden="true" size={15} />
            <span>
              {servings} {servings === 1 ? 'serving' : 'servings'}
            </span>
          </span>
        </div>

        <div className="[&>div]:mt-5">
          <RecipeTabs
            activeTab={activeTab}
            idPrefix="recipe-details"
            onChange={setActiveTab}
          />
        </div>

        <div
          aria-labelledby={`recipe-details-tab-${activeTab}`}
          className="mt-5"
          id="recipe-details-panel"
          role="tabpanel"
        >
          {activeTab === 'ingredients' && (
            <>
              <IngredientGroup
                items={availableIngredients}
                title="Available Ingredients"
                userQuantities={userQuantities}
              />
              <IngredientGroup
                items={missingIngredients}
                title="Missing Ingredients"
                userQuantities={userQuantities}
              />
            </>
          )}

          {activeTab === 'instructions' && (
            <RecipeInstructions recipe={recipe} />
          )}

          {activeTab === 'video' && (
            <VideoUnavailable recipeName={recipe.name} />
          )}
        </div>

        <Button
          className="mt-7 h-[50px] w-full"
          onClick={handleStartCooking}
          size="lg"
        >
          Start Cooking
        </Button>

        <section aria-label="Detailed recipe data" className="mt-10">
          {displayValue(recipe.description) && (
            <p className="text-sm leading-6 text-muted">{recipe.description}</p>
          )}

          <dl className="glass-panel mt-5 grid grid-cols-2 gap-4 rounded-card p-4 text-xs">
            <Fact
              label="Category"
              value={recipe.recipeCategory?.name ?? null}
            />
            <Fact label="Main ingredient" value={recipe.mainIngredient} />
            <Fact label="Recipe type" value={recipe.recipeType} />
            <Fact label="Region" value={recipe.region} />
            <Fact
              label="Preparation time"
              value={minuteLabel(recipe.preparationTimeMinutes)}
            />
            <Fact
              label="Cooking time"
              value={minuteLabel(recipe.cookingTimeMinutes)}
            />
            <Fact
              label="Total time"
              value={minuteLabel(recipe.totalTimeMinutes)}
            />
            <Fact label="Time arithmetic" value={recipe.timeArithmeticStatus} />
            <Fact label="Source yield" value={recipe.sourceYield} />
            <Fact label="Yield people" value={recipe.yieldPeople} />
            <Fact
              label="Time estimated"
              value={recipe.timeIsEstimated ? 'Yes' : 'No'}
            />
            <Fact
              label="Yield estimated"
              value={recipe.yieldIsEstimated ? 'Yes' : 'No'}
            />
          </dl>

          {activeTab === 'ingredients' && (
            <div className="mt-6">
              <h2 className="font-display text-base font-semibold text-forest-green">
                Ingredient data
              </h2>
              <div className="mt-3">
                <ApiRecipeIngredientList
                  ingredients={recipe.recipeIngredients}
                  userQuantities={userQuantities}
                />
              </div>
            </div>
          )}

          <section aria-labelledby="recipe-sources-title" className="mt-8">
            <h2
              className="font-display text-base font-semibold text-forest-green"
              id="recipe-sources-title"
            >
              Recipe sources
            </h2>
            <div className="mt-3">
              <RecipeSourceList sources={recipe.recipeSources} />
            </div>
          </section>

          <RecipeDataQualityPanel issues={recipe.dataQualityIssues} />
        </section>
      </section>
    </MobileScreen>
  )
}
