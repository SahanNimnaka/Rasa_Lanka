import { useState } from 'react'
import { Clock, Heart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { BottomNavigation } from '../../components/navigation/BottomNavigation'
import { Button } from '../../components/ui/Button'
import { ChoiceChip } from '../../components/ui/ChoiceChip'
import { RecipeRowsSkeleton } from '../../components/ui/Skeleton'
import { WireframeImagePlaceholder } from '../../components/ui/WireframeImagePlaceholder'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import {
  useRecipeCategories,
  useSavedRecipes,
  useToggleSavedRecipe,
} from '../../hooks/queries'
import type { SavedRecipeViewModel } from '../../services/mappers/savedRecipeMappers'
import { recipeImage } from '../../utils/recipePresentation'

const ALL = 'all'

interface SavedRecipeRowProps {
  item: SavedRecipeViewModel
  isPending: boolean
  onRemove: () => void
  onSelect: () => void
}

function SavedRecipeRow({ isPending, item, onRemove, onSelect }: SavedRecipeRowProps) {
  const image = recipeImage(item.recipe)

  return (
    <li className="glass-panel flex items-center gap-3 rounded-card p-2.5">
      <button
        className="flex min-w-0 flex-1 items-center gap-4 text-left"
        onClick={onSelect}
        type="button"
      >
        {image ? (
          <img
            alt=""
            className="h-[92px] w-[92px] shrink-0 rounded-lg object-cover"
            src={image}
          />
        ) : (
          <WireframeImagePlaceholder className="h-[92px] w-[92px] shrink-0" decorative />
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-display text-sm leading-snug font-semibold text-ink">
            {item.recipe.name}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span className="truncate">
              {item.recipe.category?.name ?? 'Recipe'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1">
              <Clock aria-hidden="true" size={14} />
              {item.recipe.totalMinutes === null
                ? 'Time not provided'
                : `${item.recipe.totalMinutes} min`}
            </span>
          </span>
        </span>
      </button>
      <button
        aria-label={`Remove ${item.recipe.name} from saved recipes`}
        className="flex shrink-0 items-center gap-1 rounded-full bg-chilli-red/10 px-2.5 py-2 text-xs font-semibold text-chilli-red disabled:opacity-50"
        disabled={isPending}
        onClick={onRemove}
        type="button"
      >
        <Heart aria-hidden="true" className="fill-chilli-red text-chilli-red" size={17} />
        {isPending ? 'Removing…' : 'Saved'}
      </button>
    </li>
  )
}

/** Screen 17 — the signed-in customer's saved recipes (server-backed). */
export function SavedRecipesScreen() {
  const navigate = useNavigate()
  const goBack = useNavigateBack('/home')
  const saved = useToggleSavedRecipe()
  const categoriesQuery = useRecipeCategories()
  const [filter, setFilter] = useState<string>(ALL)

  const savedQuery = useSavedRecipes()
  // Rows the customer just removed disappear immediately (optimistic).
  const items = (savedQuery.data?.pages.flatMap((page) => page.data) ?? []).filter(
    (item) =>
      !saved.isReady ||
      saved.isSaved(item.recipeId) ||
      saved.isPending(item.recipeId),
  )
  const categories = categoriesQuery.data ?? []
  const visibleItems =
    filter === ALL
      ? items
      : items.filter((item) => item.recipe.category?.slug === filter)

  return (
    <MobileScreen aria-labelledby="saved-title" className="pb-28">
      <ScreenHeader className="md:hidden" onBack={goBack} />

      <h1
        className="mt-4 font-display text-[1.9rem] leading-tight font-semibold md:mt-2 md:text-4xl"
        id="saved-title"
      >
        Saved Recipes
      </h1>

      {categories.length > 0 && (
        <div
          aria-label="Filter saved recipes by category"
          className="chip-row chip-row-wrap mt-8"
          role="group"
        >
          <ChoiceChip
            label="All"
            onClick={() => setFilter(ALL)}
            selected={filter === ALL}
          />
          {categories.map((category) => (
            <ChoiceChip
              key={category.id}
              label={category.name}
              onClick={() => setFilter(category.slug)}
              selected={filter === category.slug}
            />
          ))}
        </div>
      )}

      {savedQuery.isPending ? (
        <div className="mt-8">
          <RecipeRowsSkeleton
            className="md:grid-cols-2 md:gap-4 lg:grid-cols-3"
            count={6}
            label="Loading saved recipes..."
          />
        </div>
      ) : savedQuery.isError && items.length === 0 ? (
        <div className="glass-panel mt-8 rounded-card p-6 text-center" role="alert">
          <h2 className="font-display text-base font-semibold">
            Saved recipes could not load
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {savedQuery.error.message}
          </p>
          <Button
            className="mt-5"
            onClick={() => void savedQuery.refetch()}
            size="sm"
          >
            Try again
          </Button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="glass-panel mt-8 rounded-card p-6 text-center">
          <h2 className="font-display text-base font-semibold">
            {items.length === 0
              ? 'No saved recipes yet'
              : 'No saved recipes in this category'}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {items.length === 0
              ? 'Tap the heart on a recipe to save it here.'
              : 'Choose another category to see your saved recipes.'}
          </p>
          <Button
            className="mt-5"
            onClick={() =>
              items.length === 0 ? navigate('/search') : setFilter(ALL)
            }
            size="sm"
          >
            {items.length === 0 ? 'Browse recipes' : 'Show all saved'}
          </Button>
        </div>
      ) : (
        <ul
          aria-label="Saved recipes"
          className="stagger-children mt-8 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3"
        >
          {visibleItems.map((item) => (
            <SavedRecipeRow
              isPending={saved.isPending(item.recipeId)}
              item={item}
              key={item.recipeId}
              onRemove={() => void saved.toggle(item.recipeId, item.recipe.name)}
              onSelect={() => navigate(`/recipes/${item.recipeId}`)}
            />
          ))}
        </ul>
      )}

      {savedQuery.hasNextPage && (
        <div className="mt-6 flex justify-center">
          <Button
            disabled={savedQuery.isFetchingNextPage}
            onClick={() => void savedQuery.fetchNextPage()}
            size="sm"
            variant="secondary"
          >
            {savedQuery.isFetchingNextPage ? 'Loading more...' : 'Load more'}
          </Button>
        </div>
      )}

      <BottomNavigation />
    </MobileScreen>
  )
}
