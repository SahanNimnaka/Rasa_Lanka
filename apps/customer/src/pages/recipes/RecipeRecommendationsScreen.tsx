import { useMemo, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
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

interface RecommendationsRouteState {
  servings?: number
}

const SORT_OPTIONS: Array<{
  value: RecipeSortOption
  label: string
}> = [
  { value: 'best-match', label: 'Best match' },
  { value: 'rating', label: 'Rating' },
  { value: 'prep-time', label: 'Prep time' },
  { value: 'name', label: 'Name (A–Z)' },
]

function candidateMeta(candidate: ApiRecommendationCandidate): string | null {
  const parts = [recipeMetaLabel(candidate.summary)]
  if (candidate.matchedIngredientNames.length > 0) {
    const count = candidate.matchedIngredientNames.length
    parts.push(`${count} matching ingredient${count === 1 ? '' : 's'}`)
  }
  return parts.filter(Boolean).join(' · ') || null
}

export function RecipeRecommendationsScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const goBack = useNavigateBack('/ingredients/serving-size')
  const flow = useCookingFlow()
  const toggleSavedRecipe = useToggleSavedRecipe()

  const routeServings = (location.state as RecommendationsRouteState | null)
    ?.servings
  const servings = flow.ingredients.length
    ? flow.servings
    : (routeServings ?? flow.servings)

  const [sort, setSort] = useState<RecipeSortOption>(DEFAULT_SORT_OPTION)
  const [filters, setFilters] = useState<RecipeFilterOptions>(
    DEFAULT_RECIPE_FILTERS,
  )
  const [showFilters, setShowFilters] = useState(false)

  // IDs and quantities stay in the cooking flow for details/cooking screens.
  // The existing deterministic overlap formula intentionally uses names only.
  const selectedIngredients = flow.ingredients
  const selectedIngredientNames = useMemo(
    () => selectedIngredients.map((ingredient) => ingredient.name),
    [selectedIngredients],
  )

  const recipesQuery = useRecipes({ page: 1, per_page: 50, sort: 'name' })
  const summaries = useMemo(
    () => recipesQuery.data?.data ?? [],
    [recipesQuery.data],
  )
  const detailsQuery = useRecipeDetails(summaries.map((recipe) => recipe.id))

  const candidates = useMemo(
    () =>
      createApiRecommendationCandidates(
        summaries,
        detailsQuery.data,
        selectedIngredientNames,
      ),
    [detailsQuery.data, selectedIngredientNames, summaries],
  )

  const recipes = useMemo(
    () =>
      getRecommendedRecipes(candidates, {
        servings,
        sort,
        filters,
      }),
    [candidates, filters, servings, sort],
  )

  function handleSelectRecipe(recipeId: string) {
    flow.setServings(servings)
    flow.selectRecipe(recipeId)
    navigate(`/recipes/${recipeId}`, {
      state: { recipeId, servings },
    })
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
          Recipes for {servings} {servings === 1 ? 'person' : 'people'}
        </p>

        <div className="mt-7 flex items-center justify-between gap-3">
          <Button
            aria-controls="recipe-filter-panel"
            aria-expanded={showFilters}
            className="min-w-[104px]"
            onClick={() => setShowFilters((current) => !current)}
            size="sm"
            variant="secondary"
          >
            <SlidersHorizontal aria-hidden="true" size={16} />
            Filters
          </Button>
          <label className="flex items-center gap-2 text-xs text-muted">
            {detailsQuery.isFetching && (
              <span className="sr-only">Checking ingredient overlap...</span>
            )}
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
                <option key={option.value} value={option.value}>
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
                onChange={setFilters}
                onClear={() => setFilters(DEFAULT_RECIPE_FILTERS)}
              />
            </div>
          </aside>

          <div className="min-w-0">
            {recipesQuery.isPending ? (
              <div className="mt-8">
                <LoadingIndicator label="Loading recipe catalogue..." />
              </div>
            ) : recipesQuery.isError ? (
              <div className="mt-8 rounded-card border border-chilli-red/20 bg-white p-6 text-center">
                <h2 className="text-base font-semibold">
                  Recipe catalogue unavailable.
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {recipesQuery.error?.message ??
                    'The recipe service is temporarily unavailable.'}
                </p>
                <Button
                  className="mt-4"
                  onClick={() => void recipesQuery.refetch()}
                  size="sm"
                >
                  Try again
                </Button>
              </div>
            ) : recipes.length === 0 ? (
              <div className="mt-8 rounded-card border border-dashed border-forest-green/20 p-6 text-center">
                <h2 className="text-base font-semibold">No matching recipes</h2>
                <p className="mt-2 text-sm text-muted">
                  Try clearing a filter to see more recipes.
                </p>
                <Button
                  className="mt-4"
                  onClick={() => setFilters(DEFAULT_RECIPE_FILTERS)}
                  size="sm"
                >
                  Clear filters
                </Button>
              </div>
            ) : (
              <div className="mt-1 grid gap-5 md:grid-cols-2 xl:grid-cols-3 [&>div>button>div>div:first-child]:h-[150px] [&>div>button>div>div:first-child>img]:h-[150px]">
                {recipes.map((recipe) => (
                  <RecipeCard
                    duration={recipeDurationLabel(
                      recipe.summary.durationMinutes,
                    )}
                    image={recipeImageForName(recipe.summary.name)}
                    isFavorite={flow.favoriteRecipeIds.includes(recipe.id)}
                    key={recipe.id}
                    meta={candidateMeta(recipe)}
                    name={recipe.summary.name}
                    onSelect={() => handleSelectRecipe(recipe.id)}
                    onToggleFavorite={() => void toggleSavedRecipe(recipe.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 text-center">
          <p className="mx-auto max-w-md text-xs leading-5 text-muted">
            Ingredient overlap is calculated locally from Laravel recipe data.
            Ratings and images are not provided. These are not AI-generated
            recommendations.
            {detailsQuery.isError
              ? ' Ingredient overlap could not be loaded for some recipes.'
              : ''}
          </p>
          <p className="mt-4 text-xs font-semibold tracking-wide text-forest-green">
            Scroll to explore recipes
          </p>
        </div>
      </section>
    </MobileScreen>
  )
}
