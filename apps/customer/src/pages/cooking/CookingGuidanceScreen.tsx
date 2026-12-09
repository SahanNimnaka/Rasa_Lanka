import { useState } from 'react'
import { Play } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { CookingRecipeStateCard } from '../../components/cooking/CookingRecipeStateCard'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import { useRecipe } from '../../hooks/queries'
import { useCookingRecipeId } from '../../hooks/useCookingRecipeId'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import type { RecipeTab } from '../../types/recipe'
import {
  displayValue,
  methodSummaryParts,
  minuteLabel,
  numberedCookingSteps,
} from '../../utils/cookingRecipe'
import { cn } from '../../utils/cn'

const TABS: Array<{ id: RecipeTab; label: string }> = [
  { id: 'ingredients', label: 'Ingredients' },
  { id: 'instructions', label: 'Instructions' },
  { id: 'video', label: 'Video' },
]

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="mt-0.5 text-muted">{value}</dd>
    </div>
  )
}

export function CookingGuidanceScreen() {
  const navigate = useNavigate()
  const { recipeId } = useParams()
  const { canonicalId, hasValidId, numericId } = useCookingRecipeId(recipeId)
  const goBack = useNavigateBack(
    canonicalId ? `/cooking/${canonicalId}` : '/recipes/recommendations',
  )
  const recipeQuery = useRecipe(numericId)
  const retry = () => void recipeQuery.refetch()

  const [activeTab, setActiveTab] = useState<RecipeTab>('video')

  if (!hasValidId) {
    return (
      <CookingRecipeStateCard
        message="This cooking link does not contain a valid numeric recipe ID."
        onBack={goBack}
        title="Invalid recipe ID."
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
        message="Fetching the recipe from the Laravel API."
        onBack={goBack}
        title="Loading cooking guidance..."
      />
    )
  }

  if (recipeQuery.isError) {
    const isNotFound =
      recipeQuery.error.status === 404 || recipeQuery.error.code === 'NOT_FOUND'

    return (
      <CookingRecipeStateCard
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
        title={
          isNotFound ? 'Recipe not found.' : 'Guidance could not be loaded.'
        }
      />
    )
  }

  const recipe = recipeQuery.data
  if (!recipe) {
    return (
      <CookingRecipeStateCard
        action={
          <Button className="mt-4" onClick={retry} size="sm">
            Try again
          </Button>
        }
        message="The recipe service returned no recipe data."
        onBack={goBack}
        title="Guidance could not be loaded."
      />
    )
  }

  const instructionCount = numberedCookingSteps(recipe.instructions).length
  const summaryParts = methodSummaryParts(recipe.methodSummary)

  function handleTabChange(tab: RecipeTab) {
    if (tab === 'video') {
      setActiveTab('video')
      return
    }
    navigate(`/recipes/${recipe.id}`, { state: { tab } })
  }

  return (
    <MobileScreen aria-labelledby="guidance-title" className="pb-12">
      <ScreenHeader onBack={goBack} />

      <section className="mt-10">
        <h1
          className="font-display text-[1.9rem] leading-tight font-semibold"
          id="guidance-title"
        >
          {recipe.name}
        </h1>
        <h2 className="mt-5 font-display text-[1.15rem] font-semibold text-forest-green">
          Cooking Guidance
        </h2>

        <div
          aria-label="Recipe sections"
          className="mt-6 grid grid-cols-3 gap-1 rounded-card bg-sage p-1"
          role="tablist"
        >
          {TABS.map((tab) => (
            <button
              aria-controls="guidance-panel"
              aria-selected={activeTab === tab.id}
              className={cn(
                'min-h-10 rounded-control px-1 text-sm font-semibold transition-colors duration-200',
                activeTab === tab.id
                  ? 'bg-forest-green text-white shadow-card'
                  : 'text-muted hover:bg-white hover:text-ink',
              )}
              id={`guidance-${tab.id}-tab`}
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              role="tab"
              type="button"
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          aria-labelledby="guidance-video-tab"
          className="mt-5"
          id="guidance-panel"
          role="tabpanel"
        >
          <div
            aria-label="Video player placeholder. No video asset is connected."
            className="relative mx-auto flex h-[260px] w-full flex-col items-center justify-center overflow-hidden rounded-card border border-light-border bg-sage text-center shadow-card"
            role="group"
          >
            <span
              aria-hidden="true"
              className="flex h-16 w-16 items-center justify-center rounded-full border border-forest-green/15 bg-white text-forest-green shadow-card"
            >
              <Play className="ml-1 fill-current" size={26} />
            </span>
            <p className="mt-4 text-xs font-semibold tracking-wide text-ink">
              Video unavailable
            </p>
            <h3 className="sr-only">Video unavailable</h3>
            <p className="sr-only">
              No video asset is connected. Use the Instructions tab for written
              steps.
            </p>
          </div>

          <div
            aria-label="No video timeline is available for this recipe"
            className="glass-panel mt-3 rounded-card px-4 py-3"
            role="img"
          >
            <div className="h-1.5 w-full rounded-full bg-forest-green/10" />
            <p className="mt-2 text-center text-[11px] font-semibold text-muted">
              No video timeline is available.
            </p>
          </div>

          <section aria-labelledby="guidance-tips-title" className="mt-9">
            <h3
              className="font-display text-base font-semibold text-forest-green"
              id="guidance-tips-title"
            >
              Cooking Tips
            </h3>
            {summaryParts.length > 0 ? (
              <ul className="mt-3 grid gap-4 rounded-card border border-light-border bg-white p-4 shadow-card">
                {summaryParts.map((part) => (
                  <li
                    className="flex gap-3 text-sm leading-6 text-muted"
                    key={part.label}
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta"
                    />
                    <span>{part.value}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">
                No cooking method summary is provided.
              </p>
            )}
          </section>

          <Card className="mt-9 rounded-card p-4" id="guidance-overview">
            <h2
              className="font-display text-base font-semibold text-forest-green"
              id="guidance-overview-title"
            >
              Recipe overview
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {displayValue(recipe.description) ??
                'No description is provided.'}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <Fact
                label="Preparation"
                value={minuteLabel(recipe.preparationTimeMinutes)}
              />
              <Fact
                label="Cooking"
                value={minuteLabel(recipe.cookingTimeMinutes)}
              />
              <Fact
                label="Total"
                value={minuteLabel(recipe.totalTimeMinutes)}
              />
              <Fact
                label="Instructions"
                value={`${instructionCount} numbered ${
                  instructionCount === 1 ? 'instruction' : 'instructions'
                }`}
              />
            </dl>
          </Card>
        </div>
      </section>
    </MobileScreen>
  )
}
