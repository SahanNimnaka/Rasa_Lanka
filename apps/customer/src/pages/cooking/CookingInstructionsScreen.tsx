import { useEffect, useState } from 'react'
import { CheckCircle2, PlayCircle } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { CookingRecipeStateCard } from '../../components/cooking/CookingRecipeStateCard'
import { CookingStepCard } from '../../components/cooking/CookingStepCard'
import { CookingStepNavigation } from '../../components/cooking/CookingStepNavigation'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { ApiRecipeIngredientList } from '../../components/recipes/ApiRecipeIngredientList'
import { RecipeMediaPanel } from '../../components/recipes/RecipeMediaPanel'
import { RecipeTabs } from '../../components/recipes/RecipeTabs'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import { useRecipe } from '../../hooks/queries'
import { useCookingRecipeId } from '../../hooks/useCookingRecipeId'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { useSessionIdSet } from '../../hooks/useSessionIdSet'
import type { RecipeTab } from '../../types/recipe'
import { cookingSteps } from '../../utils/cookingRecipe'
import { recipePortionScale } from '../../utils/portionScaling'

export const COOKING_CHECKLIST_KEY_PREFIX = 'rasalanka.cooking-checklist.'

export function CookingInstructionsScreen() {
  const navigate = useNavigate()
  const { recipeId } = useParams()
  const { canonicalId, flow, hasValidId, numericId } =
    useCookingRecipeId(recipeId)
  const goBack = useNavigateBack(
    canonicalId ? `/recipes/${canonicalId}` : '/recipes/recommendations',
  )
  const recipeQuery = useRecipe(numericId)
  const retry = () => void recipeQuery.refetch()
  const checklist = useSessionIdSet(
    `${COOKING_CHECKLIST_KEY_PREFIX}${canonicalId ?? 'none'}`,
  )

  const [activeTab, setActiveTab] = useState<RecipeTab>('instructions')
  const [completedRecipeId, setCompletedRecipeId] = useState<string | null>(
    null,
  )
  const { setStepIndex, stepIndex } = flow

  const steps = recipeQuery.data ? cookingSteps(recipeQuery.data.instructions) : []

  useEffect(() => {
    if (steps.length > 0 && stepIndex > steps.length - 1) {
      setStepIndex(steps.length - 1)
    }
  }, [setStepIndex, stepIndex, steps.length])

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
            <LoadingIndicator label="Loading cooking instructions..." />
          </div>
        }
        message="Fetching the recipe."
        onBack={goBack}
        title="Loading cooking instructions..."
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
        title={
          isUnavailable ? 'Recipe not available' : 'Instructions could not be loaded'
        }
      />
    )
  }

  const recipe = recipeQuery.data
  const lastIndex = Math.max(0, steps.length - 1)
  const currentIndex = Math.min(Math.max(0, stepIndex), lastIndex)
  const isComplete = canonicalId !== null && completedRecipeId === canonicalId
  const progress = steps.length === 0
    ? 0
    : Math.round(((isComplete ? steps.length : currentIndex + 1) / steps.length) * 100)

  function handlePrevious() {
    if (currentIndex === 0) {
      return
    }
    setStepIndex(currentIndex - 1)
    setCompletedRecipeId(null)
  }

  function handleNext() {
    if (currentIndex < lastIndex) {
      setStepIndex(currentIndex + 1)
      return
    }
    setCompletedRecipeId(canonicalId)
  }

  function handleCookAgain() {
    setStepIndex(0)
    setCompletedRecipeId(null)
    checklist.clear()
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="cooking-title" className="pb-12">
      <ScreenHeader
        action={
          <Button
            onClick={() => navigate(`/cooking/${recipe.id}/guidance`)}
            size="sm"
            variant="ghost"
          >
            <PlayCircle aria-hidden="true" size={16} />
            Guidance
          </Button>
        }
        onBack={goBack}
      />

      <section className="mt-6 lg:mx-auto lg:max-w-3xl">
        <h1
          className="font-display text-[1.9rem] leading-tight font-semibold"
          id="cooking-title"
        >
          {recipe.name}
        </h1>
        <h2 className="mt-4 font-display text-[1.15rem] font-semibold text-ink">
          Step-by-Step Cooking Instructions
        </h2>

        {steps.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted">
              <span aria-live="polite">
                {isComplete
                  ? 'All steps complete'
                  : `Step ${currentIndex + 1} of ${steps.length}`}
              </span>
              <span>{progress}%</span>
            </div>
            <div
              aria-label="Cooking progress"
              aria-valuemax={steps.length}
              aria-valuemin={0}
              aria-valuenow={isComplete ? steps.length : currentIndex + 1}
              className="mt-2 h-2 overflow-hidden rounded-full bg-forest-green/10"
              role="progressbar"
            >
              <div
                className="progress-fill h-full rounded-full transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="[&>div]:mt-6">
          <RecipeTabs
            activeTab={activeTab}
            idPrefix="cooking"
            onChange={setActiveTab}
          />
        </div>

        <div
          aria-labelledby={`cooking-tab-${activeTab}`}
          className="mt-5"
          id="cooking-panel"
          role="tabpanel"
        >
          {activeTab === 'ingredients' && (
            <>
              <p className="mb-3 text-xs text-muted">
                Tap an ingredient to tick it off. Amounts marked ≈ are estimated
                for your household; the recipe's own amount is shown below each.
              </p>
              <ApiRecipeIngredientList
                checkedIds={checklist.ids}
                ingredients={recipe.ingredients}
                onToggleChecked={checklist.toggle}
                portionScale={recipePortionScale(recipe, flow.household)}
                userIngredients={flow.ingredients}
              />
            </>
          )}

          {activeTab === 'instructions' &&
            (steps.length === 0 ? (
              <Card className="text-sm text-muted">
                No cooking instructions are provided for this recipe.
              </Card>
            ) : (
              <>
                <ol aria-label="Cooking steps" className="grid gap-4">
                  {steps.map((step, index) => (
                    <li key={step.id}>
                      <CookingStepCard
                        isCurrent={index === currentIndex && !isComplete}
                        onNext={
                          index === currentIndex && !isComplete
                            ? handleNext
                            : undefined
                        }
                        step={{
                          id: step.id,
                          number: step.step,
                          title: step.text ?? '',
                          description: '',
                        }}
                      />
                    </li>
                  ))}
                </ol>
                <CookingStepNavigation
                  currentIndex={currentIndex}
                  isComplete={isComplete}
                  onNext={handleNext}
                  onPrevious={handlePrevious}
                  totalSteps={steps.length}
                />

                {isComplete && (
                  <Card
                    aria-live="polite"
                    className="mt-6 border-fresh-green/40 bg-white text-center"
                  >
                    <CheckCircle2
                      aria-hidden="true"
                      className="mx-auto text-fresh-green"
                      size={34}
                    />
                    <h3 className="mt-3 text-lg font-semibold">
                      Recipe complete!
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      You finished cooking {recipe.name}. Enjoy your meal!
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <Button onClick={handleCookAgain} size="sm" variant="secondary">
                        Start again
                      </Button>
                      <Button
                        onClick={() => navigate(`/recipes/${recipe.id}`)}
                        size="sm"
                      >
                        Back to recipe
                      </Button>
                    </div>
                  </Card>
                )}
              </>
            ))}

          {activeTab === 'video' && <RecipeMediaPanel media={recipe.media} recipeName={recipe.name} />}
        </div>
      </section>
    </MobileScreen>
  )
}
