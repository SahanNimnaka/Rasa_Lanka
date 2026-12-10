import { useMemo, useState } from 'react'
import { Info, SlidersHorizontal } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { RecipeCard } from '../../components/recipes/RecipeCard'
import { RecipeFilters } from '../../components/recipes/RecipeFilters'
import { Button } from '../../components/ui/Button'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import { useCookingFlow } from '../../context/cookingFlowStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import {
  useRecipeDetails,
  useRecipes,
  useToggleSavedRecipe,
} from '../../hooks/queries'
import {
  createApiRecommendationCandidates,
  type ApiRecommendationCandidate,
} from '../../services/apiRecommendationAdapter'
import {
  DEFAULT_RECIPE_FILTERS,
  DEFAULT_SORT_OPTION,
  getRecommendedRecipes,
  type RecipeFilterOptions,
} from '../../services/recommendationService'
import type { RecipeSortOption } from '../../types/recipe'
import {
  recipeDurationLabel,
  recipeImageForName,
  recipeMetaLabel,
} from '../../utils/recipePresentation'

/** The API caps `per_page` at 100. */
const CANDIDATE_LIMIT = 100

const SORT_OPTIONS: Array<{ value: RecipeSortOption; label: string }> = [
  { value: 'best-match', label: 'Best match' },
  { value: 'prep-time', label: 'Total time' },
  { value: 'name', label: 'Name (A–Z)' },
]

function candidateMeta(
  candidate: ApiRecommendationCandidate,
  hasSelection: boolean,
): string | null {
  const parts = [recipeMetaLabel(candidate.summary)]
  if (hasSelection && candidate.detail) {
    const count = candidate.matchedIngredientNames.length
    parts.push(
      `${count} of ${candidate.ingredientCount} ingredient${candidate.ingredientCount === 1 ? '' : 's'}`,
    )
  }
  return parts.filter(Boolean).join(' · ') || null
}

export function RecipeRecommendationsScreen() {
  const navigate = useNavigate()
  const goBack = useNavigateBack('/ingredients/serving-size')
  const flow = useCookingFlow()
  const saved = useToggleSavedRecipe()

  const servings = flow.servings
  const selectedIngredients = flow.ingredients
  const hasSelection = selectedIngredients.length > 0

  const [sort, setSort] = useState<RecipeSortOption>(
    hasSelection ? DEFAULT_SORT_OPTION : 'name',
  )
  const [filters, setFilters] = useState<RecipeFilterOptions>(
    DEFAULT_RECIPE_FILTERS,
  )
  const [showFilters, setShowFilters] = useState(false)

  const recipesQuery = useRecipes({ page: 1, per_page: CANDIDATE_LIMIT })
  const summaries = useMemo(
    () => recipesQuery.data?.data ?? [],
    [recipesQuery.data],
  )
  // Ingredient lines are only needed to compare against a selection.
  const detailsQuery = useRecipeDetails(
    hasSelection ? summaries.map((recipe) => recipe.id) : [],
  )

  const candidates = useMemo(
    () =>
      createApiRecommendationCandidates(
        summaries,
        detailsQuery.data,
        selectedIngredients,
      ),
    [detailsQuery.data, selectedIngredients, summaries],
  )

  const recipes = useMemo(
    () => getRecommendedRecipes(candidates, { servings, sort, filters }),
    [candidates, filters, servings, sort],
  )

  const totalPublished = recipesQuery.data?.pagination.total ?? 0
  const filtersActive =
    filters.highMatchOnly || filters.underThirtyMinutesOnly

  function handleSelectRecipe(recipeId: string) {
    flow.selectRecipe(recipeId)
    navigate(`/recipes/${recipeId}`)
  }

  return (
    <MobileScreen aria-labelledby="recommendations-title" className="pb-12">
      <ScreenHeader onBack={goBack} />

      <section className="mt-10">
        <h1
          className="font-display text-[1.9rem] leading-tight font-semibold"
          id="recommendations-title"
        >
          Recommended Recipes
        </h1>
        <p className="mt-3 text-sm text-muted">
          {hasSelection
            ? `Matched against ${selectedIngredients.length} selected ingredient${selectedIngredients.length === 1 ? '' : 's'} · cooking for ${servings} ${servings === 1 ? 'person' : 'people'}`
            : 'No ingredients selected — showing all published recipes.'}
        </p>

        {!hasSelection && (
          <Button
            className="mt-4"
            onClick={() => navigate('/ingredients/recognition')}
            size="sm"
            variant="secondary"
          >
            Choose your ingredients
          </Button>
        )}

        <div className="mt-7 flex items-center justify-between gap-3">
          <Button
            aria-controls="recipe-filter-panel"
            aria-expanded={showFilters}
            className="min-w-[104px] lg:hidden"
            onClick={() => setShowFilters((current) => !current)}
            size="sm"
            variant="secondary"
          >
            <SlidersHorizontal aria-hidden="true" size={16} />
            Filters
          </Button>
          <label className="ml-auto flex items-center gap-2 text-xs text-muted">
            <span>Sort:</span>
            <select
              aria-label="Sort recipes"
              className="rounded-control border border-forest-green/15 bg-white px-2 py-2 text-xs font-semibold text-ink shadow-card focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/20"
              onChange={(event) =>
                setSort(event.target.value as RecipeSortOption)
              }
              value={sort}
            >
              {SORT_OPTIONS.map((option) => (
                <option
                  disabled={option.value === 'best-match' && !hasSelection}
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(220px,280px)_minmax(0,1fr)]">
          <aside>
            <div
              className={showFilters ? 'block' : 'hidden lg:block'}
              id="recipe-filter-panel"
            >
              <RecipeFilters
                filters={filters}
                matchFilterAvailable={hasSelection}
                onChange={setFilters}
                onClear={() => setFilters(DEFAULT_RECIPE_FILTERS)}
              />
            </div>
          </aside>

          <div aria-busy={recipesQuery.isFetching} className="min-w-0">
            {recipesQuery.isPending ? (
              <div className="mt-8">
                <LoadingIndicator label="Loading recipes..." />
              </div>
            ) : recipesQuery.isError ? (
              <div
                className="mt-8 rounded-card border border-chilli-red/20 bg-white p-6 text-center"
                role="alert"
              >
                <h2 className="text-base font-semibold">
                  Recipes could not be loaded.
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {recipesQuery.error.message}
                </p>
                <Button
                  className="mt-4"
                  onClick={() => void recipesQuery.refetch()}
                  size="sm"
                >
                  Try again
                </Button>
              </div>
            ) : summaries.length === 0 ? (
              <div className="mt-8 rounded-card border border-dashed border-forest-green/20 p-6 text-center">
                <h2 className="text-base font-semibold">
                  No published recipes yet
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Recipes appear here once they have been reviewed and
                  published.
                </p>
              </div>
            ) : hasSelection && detailsQuery.isPending ? (
              <div className="mt-8">
                <LoadingIndicator label="Comparing recipe ingredients..." />
              </div>
            ) : recipes.length === 0 ? (
              <div className="mt-8 rounded-card border border-dashed border-forest-green/20 p-6 text-center">
                <h2 className="text-base font-semibold">No matching recipes</h2>
                <p className="mt-2 text-sm text-muted">
                  {filtersActive
                    ? 'Try clearing a filter to see more recipes.'
                    : 'Try choosing different ingredients.'}
                </p>
                {filtersActive && (
                  <Button
                    className="mt-4"
                    onClick={() => setFilters(DEFAULT_RECIPE_FILTERS)}
                    size="sm"
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="mt-1 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {recipes.map((recipe) => (
                  <RecipeCard
                    duration={recipeDurationLabel(recipe.summary.durationMinutes)}
                    image={recipeImageForName(recipe.summary.name)}
                    isSavePending={saved.isPending(recipe.id)}
                    isSaved={saved.isSaved(recipe.id)}
                    key={recipe.id}
                    meta={candidateMeta(recipe, hasSelection)}
                    name={recipe.summary.name}
                    onSelect={() => handleSelectRecipe(recipe.id)}
                    onToggleSaved={() =>
                      void saved.toggle(recipe.id, recipe.summary.name)
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-md gap-2 text-left text-xs leading-5 text-muted">
          <Info aria-hidden="true" className="mt-0.5 shrink-0" size={14} />
          <p>
            Recipes are ranked on this device by how many of their listed
            ingredients you selected. This is not an AI recommendation.
            Ratings are not available.
            {detailsQuery.isError
              ? ' Ingredient details could not be loaded for some recipes, so they are ranked as having no matching ingredients.'
              : ''}
            {totalPublished > CANDIDATE_LIMIT
              ? ` Only the first ${CANDIDATE_LIMIT} of ${totalPublished} published recipes are compared.`
              : ''}
          </p>
        </div>
      </section>
    </MobileScreen>
  )
}
