import { useNavigate, useParams } from 'react-router-dom'
import { CookingRecipeStateCard } from '../../components/cooking/CookingRecipeStateCard'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { RecipeMediaPanel } from '../../components/recipes/RecipeMediaPanel'
import { RecipeTabs } from '../../components/recipes/RecipeTabs'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import { useRecipe } from '../../hooks/queries'
import { useCookingRecipeId } from '../../hooks/useCookingRecipeId'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import type { RecipeTab } from '../../types/recipe'
import {
  cookingSteps,
  displayValue,
  minuteLabel,
} from '../../utils/cookingRecipe'

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="mt-0.5 text-muted">{value}</dd>
    </div>
  )
}

/** Screen 16 — cooking guidance (video area and recipe overview). */
export function CookingGuidanceScreen() {
  const navigate = useNavigate()
  const { recipeId } = useParams()
  const { canonicalId, hasValidId, numericId } = useCookingRecipeId(recipeId)
  const goBack = useNavigateBack(
    canonicalId ? `/cooking/${canonicalId}` : '/recipes/recommendations',
  )
  const recipeQuery = useRecipe(numericId)
  const retry = () => void recipeQuery.refetch()

  if (!hasValidId) {
    return (
      <CookingRecipeStateCard
        message="This cooking link is not valid."
        onBack={goBack}
        title="Recipe not found"
      />
    )
  }

  if (recipeQuery.isPending) {
    return (
      <CookingRecipeStateCard
        action={
          <div className="mt-5">
            <LoadingIndicator label="Loading cooking guidance..." />
          </div>
        }
        message="Fetching the recipe."
        onBack={goBack}
        title="Loading cooking guidance..."
      />
    )
  }

  if (recipeQuery.isError) {
    const isUnavailable =
      recipeQuery.error.status === 404 || recipeQuery.error.status === 403

    return (
      <CookingRecipeStateCard
        action={
          isUnavailable ? undefined : (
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
        title={isUnavailable ? 'Recipe not available' : 'Guidance could not be loaded'}
      />
    )
  }

  const recipe = recipeQuery.data
  const stepCount = cookingSteps(recipe.instructions).length

  function handleTabChange(tab: RecipeTab) {
    if (tab === 'video') {
      return
    }
    navigate(`/recipes/${recipe.id}`, { state: { tab } })
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="guidance-title" className="pb-12">
      <ScreenHeader onBack={goBack} />

      <section className="mt-8 lg:mx-auto lg:max-w-3xl">
        <h1
          className="font-display text-[1.9rem] leading-tight font-semibold"
          id="guidance-title"
        >
          {recipe.name}
        </h1>
        <h2 className="mt-5 font-display text-[1.15rem] font-semibold text-forest-green">
          Cooking Guidance
        </h2>

        <div className="[&>div]:mt-6">
          <RecipeTabs
            activeTab="video"
            idPrefix="guidance"
            onChange={handleTabChange}
          />
        </div>

        <div
          aria-labelledby="guidance-tab-video"
          className="mt-5"
          id="guidance-panel"
          role="tabpanel"
        >
          <RecipeMediaPanel media={recipe.media} recipeName={recipe.name} />

          <Card className="mt-8 rounded-card p-4">
            <h2 className="font-display text-base font-semibold text-forest-green">
              Recipe overview
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {displayValue(recipe.summary) ?? 'No description is provided.'}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <Fact label="Preparation" value={minuteLabel(recipe.prepMinutes)} />
              <Fact label="Cooking" value={minuteLabel(recipe.cookMinutes)} />
              <Fact label="Total" value={minuteLabel(recipe.totalMinutes)} />
              <Fact
                label="Instructions"
                value={`${stepCount} ${stepCount === 1 ? 'step' : 'steps'}`}
              />
            </dl>
          </Card>

          <Button
            className="mt-6 h-12 w-full"
            disabled={stepCount === 0}
            onClick={() => navigate(`/cooking/${recipe.id}`)}
            size="lg"
          >
            Go to step-by-step instructions
          </Button>
        </div>
      </section>
    </MobileScreen>
  )
}
