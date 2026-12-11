import { useState, type ReactNode } from 'react'
import { Clock, Info, Tag, Users } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { ApiRecipeIngredientList } from '../../components/recipes/ApiRecipeIngredientList'
import { RecipeMediaPanel } from '../../components/recipes/RecipeMediaPanel'
import { RecipeSourceList } from '../../components/recipes/RecipeSourceList'
import { RecipeTabs } from '../../components/recipes/RecipeTabs'
import { SaveRecipeButton } from '../../components/recipes/SaveRecipeButton'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import { WireframeImagePlaceholder } from '../../components/ui/WireframeImagePlaceholder'
import { useCookingFlow } from '../../context/cookingFlowStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { useRecipe, useToggleSavedRecipe } from '../../hooks/queries'
import type { RecipeDetailViewModel } from '../../services/mappers/recipeMappers'
import { parseApiId } from '../../services/queries/queryKeys'
import type { RecipeTab } from '../../types/recipe'
import {
  basisLabel,
  cookingSteps,
  displayValue,
  findUserIngredient,
  minuteLabel,
  recipeYieldLabel,
  recipeYieldPhrase,
} from '../../utils/cookingRecipe'
import { recipeImage } from '../../utils/recipePresentation'

interface RecipeDetailsRouteState {
  tab?: RecipeTab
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

interface TimeFact {
  value: string
  note: string | null
}

function Fact({ label, value: { note, value } }: { label: string; value: TimeFact }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-1 font-display text-base leading-tight font-semibold text-ink">
        {value}
      </dd>
      {note && <dd className="mt-0.5 text-[11px] leading-4 text-muted">{note}</dd>}
    </div>
  )
}

function timeFact(
  minutes: number | null,
  basis: string | null | undefined,
  text: string | null,
): TimeFact {
  if (minutes === null && displayValue(text)) {
    return { value: displayValue(text)!, note: 'source wording' }
  }
  return {
    value: minuteLabel(minutes),
    note: minutes !== null ? basisLabel(basis) : null,
  }
}

function RecipeInstructions({ recipe }: { recipe: RecipeDetailViewModel }) {
  const steps = cookingSteps(recipe.instructions)

  if (steps.length === 0) {
    return (
      <p className="text-sm text-muted">
        No cooking instructions are provided for this recipe.
      </p>
    )
  }

  return (
    <ol aria-label="Cooking instructions" className="grid gap-4">
      {steps.map((step) => (
        <li className="flex gap-3" key={step.id}>
          <span
            aria-hidden="true"
            className="text-sm font-bold text-terracotta"
          >
            {String(step.step).padStart(2, '0')}
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink">Step {step.step}</h3>
            <p className="mt-1 text-sm leading-6 text-muted">{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function RecipeDetailsScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { recipeId } = useParams()
  const goBack = useNavigateBack('/recipes/recommendations')
  const flow = useCookingFlow()
  const saved = useToggleSavedRecipe()

  const routeState = location.state as RecipeDetailsRouteState | null
  const [photoIndex, setPhotoIndex] = useState(0)
  const [activeTab, setActiveTab] = useState<RecipeTab>(
    routeState?.tab ?? 'ingredients',
  )

  const hasValidId = parseApiId(recipeId) !== null
  const recipeQuery = useRecipe(recipeId)
  const retry = () => void recipeQuery.refetch()

  if (!hasValidId) {
    return (
      <StateCard
        message="This recipe link is not valid."
        onBack={goBack}
        title="Recipe not found"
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
        message="Fetching the recipe."
        onBack={goBack}
        title="Loading recipe..."
      />
    )
  }

  if (recipeQuery.isError) {
    const { status } = recipeQuery.error
    const isUnavailable = status === 404 || status === 403

    return (
      <StateCard
        action={
          isUnavailable ? (
            <Button className="mt-4" onClick={() => navigate('/search')} size="sm">
              Browse recipes
            </Button>
          ) : (
            <Button className="mt-4" onClick={retry} size="sm">
              Try again
            </Button>
          )
        }
        message={
          isUnavailable
            ? 'This recipe does not exist or is not published.'
            : recipeQuery.error.message
        }
        onBack={goBack}
        title={isUnavailable ? 'Recipe not available' : 'Recipe could not be loaded'}
      />
    )
  }

  const recipe = recipeQuery.data
  const gallery = recipe.images
  const shownPhoto = gallery[photoIndex] ?? gallery[0] ?? null
  const image = shownPhoto?.url ?? recipeImage(recipe)
  const yieldLabel = recipeYieldLabel(recipe)
  const hasSelection = flow.ingredients.length > 0
  const matchedCount = recipe.ingredients.filter(
    (line) => findUserIngredient(line, flow.ingredients) !== undefined,
  ).length
  const steps = cookingSteps(recipe.instructions)
  const isResuming =
    flow.selectedRecipeId === recipe.id && flow.stepIndex > 0 && steps.length > 0

  function handleStartCooking() {
    flow.selectRecipe(recipe.id)
    navigate(`/cooking/${recipe.id}`)
  }

  return (
    <MobileScreen aria-labelledby="recipe-details-title" className="pb-12">
      <ScreenHeader onBack={goBack} />

      <div className="lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-10">
        <div className="lg:sticky lg:top-24">
          <div className="relative mt-2 overflow-hidden rounded-card">
            {image ? (
              <img
                alt={shownPhoto?.altText ?? recipe.name}
                className="h-[220px] w-full rounded-card object-cover md:h-[320px] lg:h-[380px]"
                src={image}
              />
            ) : (
              <WireframeImagePlaceholder
                accessibleLabel={`No photo is available for ${recipe.name}`}
                className="h-[220px] w-full rounded-card md:h-[320px] lg:h-[380px]"
                label="Photo not available yet"
              />
            )}
            <SaveRecipeButton
              className="absolute right-3 top-3"
              isPending={saved.isPending(recipe.id)}
              isSaved={saved.isSaved(recipe.id)}
              onToggle={() => void saved.toggle(recipe.id, recipe.name)}
              recipeName={recipe.name}
              size="md"
            />
          </div>
          {gallery.length > 1 && (
            <div aria-label="Recipe photos" className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group">
              {gallery.map((photo, index) => (
                <button
                  aria-label={`Show photo ${index + 1} of ${gallery.length}`}
                  aria-pressed={photo === shownPhoto}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    photo === shownPhoto ? 'border-fresh-green' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  key={photo.id}
                  onClick={() => setPhotoIndex(index)}
                  type="button"
                >
                  <img alt="" className="h-full w-full object-cover" loading="lazy" src={photo.url} />
                </button>
              ))}
            </div>
          )}

          <section className="mt-6">
            {recipe.category && (
              <button
                className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-1 text-xs font-semibold text-forest-green"
                onClick={() =>
                  navigate(`/search?category=${encodeURIComponent(recipe.category!.slug)}`)
                }
                type="button"
              >
                <Tag aria-hidden="true" size={12} />
                {recipe.category.name}
              </button>
            )}
            <h1
              className="mt-3 font-display text-[2rem] leading-tight font-semibold"
              id="recipe-details-title"
            >
              {recipe.name}
            </h1>
            {recipe.originLabel && (
              <p className="mt-1 text-sm text-muted">{recipe.originLabel}</p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              <span className="flex items-center gap-1.5">
                <Clock aria-hidden="true" size={15} />
                <span>
                  {recipe.totalMinutes === null
                    ? 'Total time not provided'
                    : `${recipe.totalMinutes} min total`}
                </span>
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-ink">
                <Users aria-hidden="true" size={15} />
                <span>{recipeYieldPhrase(recipe) ?? 'Yield not provided'}</span>
              </span>
            </div>

            {displayValue(recipe.summary) && (
              <p className="mt-4 text-sm leading-6 text-muted">{recipe.summary}</p>
            )}

            <dl className="mt-5 grid grid-cols-3 divide-x divide-light-border rounded-card border border-light-border bg-white shadow-card [&>div]:px-3 [&>div]:py-3.5 [&>div:first-child]:pl-4">
              <Fact
                label="Preparation"
                value={timeFact(recipe.prepMinutes, recipe.timeBasis?.preparation, recipe.timeText.preparation)}
              />
              <Fact
                label="Cooking"
                value={timeFact(recipe.cookMinutes, recipe.timeBasis?.cooking, recipe.timeText.cooking)}
              />
              <Fact
                label="Total"
                value={timeFact(recipe.totalMinutes, recipe.timeBasis?.total, recipe.timeText.total)}
              />
            </dl>

            {hasSelection && (
              <div
                className="mt-4 flex gap-2 rounded-card border border-forest-green/15 bg-sage/50 p-3 text-xs leading-5 text-ink"
                role="note"
              >
                <Info aria-hidden="true" className="mt-0.5 shrink-0 text-forest-green" size={14} />
                <p>
                  You are cooking for {flow.servings}{' '}
                  {flow.servings === 1 ? 'person' : 'people'}. Quantities are
                  shown as written in the original recipe
                  {yieldLabel ? ` (${yieldLabel})` : ''} and are not adjusted
                  for your serving size.
                </p>
              </div>
            )}
          </section>
        </div>

        <section className="mt-2 lg:mt-0">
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
                {hasSelection && recipe.ingredients.length > 0 && (
                  <p className="mb-3 text-xs font-semibold text-forest-green">
                    You have {matchedCount} of {recipe.ingredients.length}{' '}
                    listed ingredients.
                  </p>
                )}
                <ApiRecipeIngredientList
                  ingredients={recipe.ingredients}
                  userIngredients={flow.ingredients}
                />
              </>
            )}

            {activeTab === 'instructions' && <RecipeInstructions recipe={recipe} />}

            {activeTab === 'video' && <RecipeMediaPanel recipeName={recipe.name} />}
          </div>

          <Button
            className="mt-7 h-[50px] w-full"
            disabled={steps.length === 0}
            onClick={handleStartCooking}
            size="lg"
          >
            {isResuming
              ? `Resume Cooking (step ${Math.min(flow.stepIndex + 1, steps.length)})`
              : 'Start Cooking'}
          </Button>
          {steps.length === 0 && (
            <p className="mt-2 text-center text-xs text-muted">
              Cooking mode needs written instructions, which this recipe does
              not have yet.
            </p>
          )}

          <section aria-labelledby="recipe-sources-title" className="mt-10">
            <h2
              className="font-display text-base font-semibold text-forest-green"
              id="recipe-sources-title"
            >
              Recipe sources
            </h2>
            <div className="mt-3">
              <RecipeSourceList sources={recipe.sources} />
            </div>
          </section>
        </section>
      </div>
    </MobileScreen>
  )
}
