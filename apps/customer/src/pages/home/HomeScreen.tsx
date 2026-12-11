import {
  ArrowRight,
  Bookmark,
  Camera,
  Clock,
  ImageUp,
  UtensilsCrossed,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  useRecipeCategories,
  useRecipes,
  useToggleSavedRecipe,
} from '../../hooks/queries'
import { useAuth } from '../../context/authStore'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { BottomNavigation } from '../../components/navigation/BottomNavigation'
import { RecipeCard } from '../../components/recipes/RecipeCard'
import { BrandLogo } from '../../components/BrandLogo'
import { Button } from '../../components/ui/Button'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import {
  recipeDurationLabel,
  recipeImage,
  recipeMetaLabel,
} from '../../utils/recipePresentation'

const shortcuts = [
  {
    icon: UtensilsCrossed,
    label: 'Find Recipes',
    to: '/search',
    tile: 'bg-terracotta text-white',
  },
  {
    icon: Bookmark,
    label: 'Saved Recipes',
    to: '/saved',
    tile: 'bg-white text-terracotta',
  },
  {
    icon: Clock,
    label: 'History',
    to: '/history',
    tile: 'bg-white text-forest-green',
  },
] as const

const HOME_RECIPE_COUNT = 4

function firstName(name: string | undefined): string | null {
  const first = name?.trim().split(/\s+/)[0]
  return first ? first : null
}

export function HomeScreen() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const saved = useToggleSavedRecipe()
  const recipesQuery = useRecipes({ page: 1, per_page: HOME_RECIPE_COUNT })
  const categoriesQuery = useRecipeCategories()

  const recipes = recipesQuery.data?.data ?? []
  const categories = categoriesQuery.data ?? []
  const greetingName = firstName(user?.name)

  return (
    <MobileScreen aria-labelledby="home-title" className="pb-28">
      <header className="flex min-h-14 items-center justify-between pt-[50px] md:hidden">
        <BrandLogo
          imageAlt="RasaLanka logo"
          size="sm"
          src="/rasalanka-logo.svg"
        />
        {!user && (
          <Button
            className="min-h-9 px-3 text-sm"
            onClick={() => navigate('/login')}
            size="sm"
            variant="secondary"
          >
            Log in
          </Button>
        )}
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-8 lg:items-start">
        <div>
          <section className="mt-[29px]">
            <h1
              className="font-display text-[1.8rem] leading-tight"
              id="home-title"
            >
              {greetingName ? `Welcome, ${greetingName}` : 'Welcome'}
            </h1>
            <p className="mt-2 text-sm leading-[1.55] text-secondary-text">
              Discover Sri Lankan recipes from
              <br />
              the ingredients you have.
            </p>
          </section>

          <div className="mt-6 grid gap-1 lg:grid-cols-1">
            <button
              className="group h-[86px] w-full overflow-hidden rounded-card bg-terracotta text-left text-white"
              onClick={() => navigate('/ingredients/camera')}
              type="button"
            >
              <span className="flex h-full items-center gap-5 px-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10">
                  <Camera aria-hidden="true" size={24} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-semibold">
                    Scan Ingredients
                  </span>
                  <span className="mt-1 block text-xs leading-4 text-white/80">
                    Photograph your ingredients, then confirm them
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="shrink-0 transition-transform group-hover:translate-x-1"
                  size={18}
                />
              </span>
            </button>

            <button
              className="group h-[86px] w-full overflow-hidden rounded-card bg-sage text-left text-forest-green"
              onClick={() => navigate('/ingredients/upload')}
              type="button"
            >
              <span className="flex h-full items-center gap-5 px-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-forest-green/15 bg-white/60">
                  <ImageUp aria-hidden="true" size={24} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-semibold">
                    Upload Image
                  </span>
                  <span className="mt-1 block text-xs leading-4 text-forest-green/75">
                    Choose an image from your gallery
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="shrink-0 transition-transform group-hover:translate-x-1"
                  size={18}
                />
              </span>
            </button>
          </div>

          <div className="mt-[15px] grid grid-cols-3 gap-[9px]">
            {shortcuts.map(({ icon: Icon, label, to, tile }) => (
              <button key={to} onClick={() => navigate(to)} type="button">
                <div
                  className={`flex h-[58px] flex-col items-center justify-center gap-1.5 rounded-card border border-light-border px-1 py-2 text-center shadow-card ${tile}`}
                >
                  <Icon aria-hidden="true" size={18} strokeWidth={1.9} />
                  <span className="text-[11px] font-semibold leading-tight">
                    {label}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <section aria-labelledby="categories-title" className="mt-[39px]">
            <h2
              className="font-display text-lg font-semibold"
              id="categories-title"
            >
              Browse by Category
            </h2>
            {categoriesQuery.isPending ? (
              <div className="mt-4">
                <LoadingIndicator label="Loading categories..." />
              </div>
            ) : categoriesQuery.isError ? (
              <p className="mt-3 text-xs text-secondary-text">
                Categories are unavailable right now.{' '}
                <button
                  className="font-semibold text-terracotta underline"
                  onClick={() => void categoriesQuery.refetch()}
                  type="button"
                >
                  Retry
                </button>
              </p>
            ) : (
              <ul
                aria-label="Recipe categories"
                className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-3"
              >
                {categories.map((category) => (
                  <li key={category.id}>
                    <button
                      className="group relative flex aspect-[4/3] w-full items-end overflow-hidden rounded-card border border-light-border bg-gradient-to-br from-warm-cream to-sage text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-elevated focus-visible:ring-2 focus-visible:ring-forest-green focus-visible:ring-offset-2 focus-visible:outline-none"
                      onClick={() =>
                        navigate(`/search?category=${encodeURIComponent(category.slug)}`)
                      }
                      type="button"
                    >
                      {category.imageUrl ? (
                        <img
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                          src={category.imageUrl}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center font-display text-3xl font-bold text-forest-green/25 before:content-[attr(data-initial)]"
                          data-initial={category.name.charAt(0)}
                        />
                      )}
                      <span
                        className={
                          category.imageUrl
                            ? 'relative w-full bg-gradient-to-t from-black/70 to-transparent px-2 pt-5 pb-1.5 text-xs font-semibold text-white'
                            : 'relative w-full px-2 pb-1.5 text-xs font-semibold text-forest-green'
                        }
                      >
                        {category.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="recipes-title" className="mt-8">
            <div className="flex items-center justify-between gap-3">
              <h2
                className="font-display text-lg font-semibold"
                id="recipes-title"
              >
                Sri Lankan Recipes
              </h2>
              {recipes.length > 0 && (
                <Button
                  className="min-h-8 px-2 text-xs"
                  onClick={() => navigate('/search')}
                  size="sm"
                  variant="ghost"
                >
                  See all
                </Button>
              )}
            </div>

            {recipesQuery.isPending ? (
              <div className="mt-5">
                <LoadingIndicator label="Loading recipes..." />
              </div>
            ) : recipesQuery.isError ? (
              <div
                className="mt-4 rounded-card border border-light-border bg-white p-5 text-center"
                role="alert"
              >
                <h3 className="text-sm font-bold text-dark-text">
                  Recipes could not be loaded.
                </h3>
                <p className="mt-1 text-xs leading-5 text-secondary-text">
                  {recipesQuery.error.message}
                </p>
                <Button
                  className="mt-3"
                  onClick={() => void recipesQuery.refetch()}
                  size="sm"
                >
                  Try again
                </Button>
              </div>
            ) : recipes.length === 0 ? (
              <div className="mt-4 rounded-card border border-light-border p-6 text-center">
                <h3 className="text-sm font-bold text-dark-text">
                  No recipes are available yet.
                </h3>
                <p className="mt-1 text-xs leading-5 text-secondary-text">
                  Recipes appear here once they have been reviewed and
                  published.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-[11px]">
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
            )}
          </section>
        </div>
      </div>

      <BottomNavigation />
    </MobileScreen>
  )
}
