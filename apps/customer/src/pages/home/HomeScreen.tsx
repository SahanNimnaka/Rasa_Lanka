import {
  ArrowRight,
  Bookmark,
  Camera,
  Clock,
  ImageUp,
  Search,
  UtensilsCrossed,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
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
import { Input } from '../../components/ui/Input'
import { RecipeGridSkeleton, Skeleton } from '../../components/ui/Skeleton'
import {
  categoryImageFor,
  recipeDurationLabel,
  recipeImage,
  recipeMetaLabel,
} from '../../utils/recipePresentation'

const HERO_IMAGE = categoryImageFor('parippu') ?? undefined

const shortcuts = [
  {
    icon: UtensilsCrossed,
    label: 'Find Recipes',
    to: '/search',
    tile: 'bg-white text-terracotta',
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

const HOME_RECIPE_COUNT = 6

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
  const [searchText, setSearchText] = useState('')

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    const query = searchText.trim()
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search')
  }

  return (
    <MobileScreen aria-labelledby="home-title" className="pb-28">
      <header className="flex min-h-14 items-center justify-between pt-4 md:hidden">
        <BrandLogo
          imageAlt="RasaLanka logo"
          size="sm"
          src="/rasalanka-logo.png"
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
          <section className="relative mt-4 overflow-hidden rounded-[28px] shadow-elevated md:mt-2">
            <img
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              src={HERO_IMAGE}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#1f2a22]/90 via-[#1f2a22]/65 to-[#1f2a22]/10"
            />
            <div className="relative px-5 py-7 text-white md:px-7 md:py-10">
              <p className="text-xs font-semibold tracking-[0.18em] text-white/75 uppercase">
                Ayubowan
              </p>
              <h1
                className="mt-1 font-display text-[1.9rem]! leading-tight font-semibold text-white!"
                id="home-title"
              >
                {greetingName ? `Welcome, ${greetingName}` : 'Welcome'}
              </h1>
              <p className="mt-2 max-w-[230px] text-sm leading-[1.5] text-white/85">
                Discover Sri Lankan recipes from the ingredients you have.
              </p>
            </div>
          </section>

          <form className="mt-4" onSubmit={handleSearch} role="search">
            <Input
              className="rounded-2xl text-base"
              endAdornment={
                <button
                  aria-label="Search"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta text-white transition-colors hover:bg-terracotta-dark"
                  type="submit"
                >
                  <Search aria-hidden="true" size={18} />
                </button>
              }
              enterKeyHint="search"
              hideLabel
              label="Search recipes by name"
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="What would you like to cook?"
              type="search"
              value={searchText}
            />
          </form>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              className="group relative w-full overflow-hidden rounded-[22px] bg-terracotta text-left text-white shadow-card transition-transform hover:-translate-y-0.5"
              onClick={() => navigate('/ingredients/camera')}
              type="button"
            >
              <span className="flex h-full flex-col gap-3 p-4">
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
                  className="absolute right-4 top-5 shrink-0 transition-transform group-hover:translate-x-1"
                  size={18}
                />
              </span>
            </button>

            <button
              className="group relative w-full overflow-hidden rounded-[22px] bg-sage text-left text-forest-green shadow-card transition-transform hover:-translate-y-0.5"
              onClick={() => navigate('/ingredients/upload')}
              type="button"
            >
              <span className="flex h-full flex-col gap-3 p-4">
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
                  className="absolute right-4 top-5 shrink-0 transition-transform group-hover:translate-x-1"
                  size={18}
                />
              </span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-3">
            {shortcuts.map(({ icon: Icon, label, to, tile }) => (
              <button key={to} onClick={() => navigate(to)} type="button">
                <span
                  className={`flex h-[64px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-light-border px-1 py-2 text-center shadow-card transition-transform hover:-translate-y-0.5 ${tile}`}
                >
                  <Icon aria-hidden="true" size={18} strokeWidth={1.9} />
                  <span className="text-[11px] font-semibold leading-tight">
                    {label}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <section aria-labelledby="categories-title" className="mt-8 lg:mt-2">
            <h2
              className="font-display text-lg font-semibold"
              id="categories-title"
            >
              Browse by Category
            </h2>
            {categoriesQuery.isPending ? (
              <div
                className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-3"
                role="status"
              >
                <span className="sr-only">Loading categories...</span>
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton
                    className="h-[84px] rounded-2xl md:h-[96px] lg:h-[200px]"
                    key={index}
                  />
                ))}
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
                className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-3"
              >
                {categories.map((category) => {
                  const photo =
                    category.imageUrl || categoryImageFor(category.slug)
                  return (
                    <li key={category.id}>
                      <button
                        className="group relative flex h-[84px] w-full items-end overflow-hidden rounded-2xl bg-sage text-left shadow-card md:h-[96px] lg:h-[200px]"
                        onClick={() =>
                          navigate(
                            `/search?category=${encodeURIComponent(category.slug)}`,
                          )
                        }
                        type="button"
                      >
                        {photo && (
                          <img
                            alt=""
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            src={photo}
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent"
                        />
                        <span className="relative w-full px-2.5 pb-2 text-xs font-semibold text-white">
                          {category.name}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section aria-labelledby="recipes-title" className="mt-8 lg:mt-12">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold" id="recipes-title">
            Sri Lankan Recipes
          </h2>
          {recipes.length > 0 && (
            <Button
              className="min-h-11 px-2 text-sm font-semibold text-terracotta"
              onClick={() => navigate('/search')}
              size="sm"
              variant="ghost"
            >
              See all
            </Button>
          )}
        </div>

        {recipesQuery.isPending ? (
          <div className="mt-4">
            <RecipeGridSkeleton
              className="grid-cols-2 md:grid-cols-3 md:gap-5"
              count={HOME_RECIPE_COUNT}
              label="Loading recipes..."
            />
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
              Recipes appear here once they have been reviewed and published.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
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

      <BottomNavigation />
    </MobileScreen>
  )
}
