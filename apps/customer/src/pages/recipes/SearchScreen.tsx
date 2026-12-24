import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { BottomNavigation } from '../../components/navigation/BottomNavigation'
import { RecipeCard } from '../../components/recipes/RecipeCard'
import { Button } from '../../components/ui/Button'
import { ChoiceChip } from '../../components/ui/ChoiceChip'
import { Input } from '../../components/ui/Input'
import { RecipeGridSkeleton } from '../../components/ui/Skeleton'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import {
  useRecipeCategories,
  useRecipes,
  useToggleSavedRecipe,
} from '../../hooks/queries'
import { cn } from '../../utils/cn'
import type { RecipeListParams } from '../../types/apiRecipes'
import {
  recipeDurationLabel,
  recipeImage,
  recipeMetaLabel,
} from '../../utils/recipePresentation'

export const SEARCH_PAGE_SIZE = 12
const SEARCH_DELAY_MS = 300

type CookingTimeFilter = 'all' | 'under-15' | '15-30' | '30-plus'

const TIME_OPTIONS: Array<{ value: Exclude<CookingTimeFilter, 'all'>; label: string }> = [
  { value: 'under-15', label: 'Under 15 min' },
  { value: '15-30', label: '15–30 min' },
  { value: '30-plus', label: '30+ min' },
]

function parseTimeFilter(value: string | null): CookingTimeFilter {
  return value === 'under-15' || value === '15-30' || value === '30-plus'
    ? value
    : 'all'
}

function parsePage(value: string | null): number {
  const page = Number(value)
  return Number.isInteger(page) && page > 0 ? page : 1
}

function matchesCookingTime(
  minutes: number | null,
  filter: CookingTimeFilter,
): boolean {
  if (filter === 'all') {
    return true
  }
  if (minutes === null) {
    return false
  }
  if (filter === 'under-15') {
    return minutes < 15
  }
  if (filter === '15-30') {
    return minutes >= 15 && minutes < 30
  }
  return minutes >= 30
}

/**
 * Screen 18 — search and filters. Search text and category are applied by the
 * API (`search`, `category`); the cooking-time filter has no API parameter and
 * is applied to the loaded page, which the screen says explicitly.
 */
export function SearchScreen() {
  const navigate = useNavigate()
  const goBack = useNavigateBack('/home')
  const saved = useToggleSavedRecipe()
  const [searchParams, setSearchParams] = useSearchParams()

  const appliedQuery = searchParams.get('q')?.trim() ?? ''
  const category = searchParams.get('category')?.trim() ?? ''
  const cookingTime = parseTimeFilter(searchParams.get('time'))
  const page = parsePage(searchParams.get('page'))

  const [draftQuery, setDraftQuery] = useState(appliedQuery)
  // Keep the input in step with the URL when it changes from outside the
  // input (browser back/forward, a link). Adjusting state during render is
  // React's recommended pattern for deriving state from a changing prop.
  const [syncedQuery, setSyncedQuery] = useState(appliedQuery)
  if (syncedQuery !== appliedQuery) {
    setSyncedQuery(appliedQuery)
    if (draftQuery.trim() !== appliedQuery) {
      setDraftQuery(appliedQuery)
    }
  }
  const [debouncedQuery] = useDebouncedValue(draftQuery, SEARCH_DELAY_MS)

  const updateParams = useCallback(
    (changes: Partial<Record<'q' | 'category' | 'time' | 'page', string | null>>) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '' || value === undefined) {
            next.delete(key)
          } else {
            next.set(key, value)
          }
        }
        if (!('page' in changes)) {
          next.delete('page')
        }
        return next
      },
      { replace: true },
    ),
    [setSearchParams],
  )

  // Apply typed text once the user pauses. Only a change of the debounced
  // value triggers this, so browser back/forward is never overridden.
  const searchInputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLElement>(null)
  const lastDebounced = useRef(debouncedQuery)
  useEffect(() => {
    if (lastDebounced.current === debouncedQuery) {
      return
    }
    lastDebounced.current = debouncedQuery
    if (debouncedQuery.trim() === appliedQuery) {
      return
    }
    updateParams({ q: debouncedQuery.trim() })
  }, [appliedQuery, debouncedQuery, updateParams])

  const categoriesQuery = useRecipeCategories()
  const categories = categoriesQuery.data ?? []
  const activeCategory = categories.find((item) => item.slug === category)

  const recipeParams: RecipeListParams = {
    page,
    per_page: SEARCH_PAGE_SIZE,
    ...(appliedQuery ? { search: appliedQuery } : {}),
    ...(category ? { category } : {}),
  }
  const recipesQuery = useRecipes(recipeParams)

  const loaded = recipesQuery.data?.data ?? []
  const recipes = loaded.filter((recipe) =>
    matchesCookingTime(recipe.durationMinutes, cookingTime),
  )
  const pagination = recipesQuery.data?.pagination
  const hasFilters = Boolean(appliedQuery || category || cookingTime !== 'all')

  function goToPage(nextPage: number) {
    updateParams({ page: String(nextPage) })
    resultsRef.current?.scrollIntoView?.({ block: 'start' })
  }

  function resetFilters() {
    setDraftQuery('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  return (
    <MobileScreen aria-labelledby="search-title" className="pb-28">
      <ScreenHeader className="md:hidden" onBack={goBack} />

      <h1
        className="mt-4 font-display text-[1.9rem] leading-tight font-semibold md:mt-2 md:text-4xl"
        id="search-title"
      >
        Find Recipes
      </h1>

      <div className="mt-4 grid grid-cols-1 gap-6 md:mt-8 md:gap-8 lg:grid-cols-[minmax(260px,300px)_minmax(0,1fr)] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              updateParams({ q: draftQuery.trim() })
            }}
            role="search"
          >
            <Input
              className="rounded-2xl text-base text-ink placeholder:text-muted"
              endAdornment={
                draftQuery ? (
                  <button
                    aria-label="Clear search"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sage hover:text-dark-text"
                    onClick={() => {
                      setDraftQuery('')
                      updateParams({ q: null })
                      searchInputRef.current?.focus()
                    }}
                    type="button"
                  >
                    <X aria-hidden="true" size={18} />
                  </button>
                ) : (
                  <Search
                    aria-hidden="true"
                    className="mr-2 text-muted"
                    size={18}
                  />
                )
              }
              enterKeyHint="search"
              hideLabel
              label="Search recipes by name"
              onChange={(event) => setDraftQuery(event.target.value)}
              placeholder="Search recipes by name"
              ref={searchInputRef}
              type="search"
              value={draftQuery}
            />
          </form>

          <div className="mt-4 flex items-center justify-between md:mt-7">
            <h2 className="font-display text-base font-semibold">Filters</h2>
            <Button
              disabled={!hasFilters}
              onClick={resetFilters}
              size="sm"
              variant="ghost"
            >
              Reset
            </Button>
          </div>

          <section
            aria-labelledby="category-title"
            className="mt-2 lg:mt-5 lg:rounded-2xl lg:border lg:border-light-border lg:bg-white lg:p-4 lg:shadow-card"
          >
            <h3
              className="font-display text-sm font-semibold text-ink"
              id="category-title"
            >
              Category
            </h3>
            <div
              aria-label="Recipe category"
              className="chip-row chip-row-wrap mt-1.5 lg:mt-3"
              role="group"
            >
              <ChoiceChip
                label="All"
                onClick={() => updateParams({ category: null })}
                selected={category === ''}
              />
              {categoriesQuery.isPending ? (
                <p className="self-center whitespace-nowrap text-xs text-muted">Loading categories...</p>
              ) : categoriesQuery.isError ? (
                <p className="text-xs text-chilli-red">
                  Categories are unavailable.
                </p>
              ) : (
                categories.map((item) => (
                  <ChoiceChip
                    key={item.id}
                    label={item.name}
                    onClick={() => updateParams({ category: item.slug })}
                    selected={category === item.slug}
                  />
                ))
              )}
            </div>
          </section>

          <section
            aria-labelledby="cooking-time-title"
            className="mt-4 lg:mt-5 lg:rounded-2xl lg:border lg:border-light-border lg:bg-white lg:p-4 lg:shadow-card"
          >
            <h3
              className="font-display text-sm font-semibold text-ink"
              id="cooking-time-title"
            >
              Total Cooking Time
            </h3>
            <div
              aria-label="Cooking time"
              className="chip-row chip-row-wrap mt-1.5 lg:mt-3"
              role="group"
            >
              {TIME_OPTIONS.map((option) => (
                <ChoiceChip
                  key={option.value}
                  label={option.label}
                  onClick={() =>
                    updateParams({
                      time: cookingTime === option.value ? null : option.value,
                    })
                  }
                  selected={cookingTime === option.value}
                />
              ))}
            </div>
            {cookingTime !== 'all' && (
              <p className="mt-2 text-xs leading-5 text-muted">
                Time is filtered within the current page of results. Recipes
                without a total time are hidden by this filter.
              </p>
            )}
          </section>
        </div>

        <section
          aria-labelledby="search-results-title"
          className="scroll-mt-4 md:scroll-mt-24"
          ref={resultsRef}
        >
          <h2 className="text-lg font-bold" id="search-results-title">
            {activeCategory ? `${activeCategory.name} recipes` : 'Recipes'}
          </h2>

          {recipesQuery.isPending ? (
            <div className="mt-6">
              <RecipeGridSkeleton
                className="grid-cols-2 md:gap-4 xl:grid-cols-3"
                count={6}
                label="Searching recipes..."
              />
            </div>
          ) : recipesQuery.isError ? (
            <div
              className="mt-5 rounded-lg border border-chilli-red/20 bg-white/70 p-6 text-center"
              role="alert"
            >
              <h3 className="text-base font-bold">Recipe search failed.</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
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
          ) : recipes.length === 0 ? (
            <div className="mt-5 rounded-lg border border-progress-track/50 p-6 text-center">
              <h3 className="text-base font-bold">
                {hasFilters
                  ? 'No recipes match these filters.'
                  : 'No recipes are available yet.'}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                {hasFilters
                  ? 'Try a different search or category.'
                  : 'Recipes appear here once they have been published.'}
              </p>
              {hasFilters && (
                <Button className="mt-4" onClick={resetFilters} size="sm">
                  Reset filters
                </Button>
              )}
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted" aria-live="polite">
              {pagination
                ? `${pagination.total} ${pagination.total === 1 ? 'recipe' : 'recipes'} found`
                : `${recipes.length} recipes`}
              {cookingTime !== 'all'
                ? ` · ${recipes.length} on this page match the time filter`
                : ''}
            </p>
          )}

          <div
            aria-busy={recipesQuery.isFetching}
            className={cn(
              'stagger-children mt-4 grid grid-cols-2 gap-3 transition-opacity md:gap-4 xl:grid-cols-3',
              // Old results stay visible while new ones load; dim them so it shows.
              recipesQuery.isPlaceholderData && 'opacity-50',
            )}
          >
            {recipes.map((recipe) => (
              <RecipeCard
                compact
                duration={recipeDurationLabel(recipe.durationMinutes)}
                image={recipeImage(recipe)}
                isSavePending={saved.isPending(recipe.id)}
                isSaved={saved.isSaved(recipe.id)}
                key={recipe.id}
                meta={recipeMetaLabel(recipe)}
                name={recipe.name}
                onSelect={() => navigate(`/recipes/${recipe.id}`)}
                onToggleSaved={() => void saved.toggle(recipe.id, recipe.name)}
              />
            ))}
          </div>

          {pagination && pagination.last_page > 1 && (
            <nav
              aria-label="Recipe result pages"
              className="mt-6 flex items-center justify-center gap-3"
            >
              <Button
                disabled={page <= 1 || recipesQuery.isFetching}
                onClick={() => goToPage(page - 1)}
                size="sm"
                variant="secondary"
              >
                <ChevronLeft aria-hidden="true" size={16} />
                Previous
              </Button>
              <span className="text-xs font-bold text-muted">
                Page {pagination.current_page} of {pagination.last_page}
              </span>
              <Button
                disabled={
                  page >= pagination.last_page || recipesQuery.isFetching
                }
                onClick={() => goToPage(page + 1)}
                size="sm"
                variant="secondary"
              >
                Next
                <ChevronRight aria-hidden="true" size={16} />
              </Button>
            </nav>
          )}
        </section>
      </div>

      <BottomNavigation />
    </MobileScreen>
  )
}
