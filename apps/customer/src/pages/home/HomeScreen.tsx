import {
  ArrowRight,
  Bookmark,
  ChefHat,
  Camera,
  Clock,
  ImageUp,
  Search,
  UtensilsCrossed,
} from 'lucide-react'
import { useState, type CSSProperties, type FormEvent } from 'react'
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
  pickVariedRecipes,
  quickRecipes,
  recipeDurationLabel,
  recipeImage,
  recipeMetaLabel,
  timeOfDayGreeting,
} from '../../utils/recipePresentation'

const HERO_IMAGE = categoryImageFor('pumpkin') ?? undefined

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
/** Enough of the catalogue to pick a mix of categories and quick dishes. */
const HOME_RECIPE_POOL = 60
const QUICK_MAX_MINUTES = 30

function firstName(name: string | undefined): string | null {
  const first = name?.trim().split(/\s+/)[0]
  return first ? first : null
}

export function HomeScreen() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const saved = useToggleSavedRecipe()
  const recipesQuery = useRecipes({ page: 1, per_page: HOME_RECIPE_POOL })
  const categoriesQuery = useRecipeCategories()

  const pool = recipesQuery.data?.data ?? []
  const recipes = pickVariedRecipes(pool, HOME_RECIPE_COUNT)
  const quick = pickVariedRecipes(
    quickRecipes(pool, QUICK_MAX_MINUTES, recipes),
    8,
  )
  const recipeTotal = recipesQuery.data?.pagination.total ?? null
  const categories = categoriesQuery.data ?? []
  const greetingName = firstName(user?.name)
  const [searchText, setSearchText] = useState('')
  const [greeting] = useState(() => timeOfDayGreeting(new Date().getHours()))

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
          <section className="rise-in relative mt-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3a6b54] via-forest-green to-[#1f3b2f] shadow-elevated md:mt-2">
            <span
              aria-hidden="true"
              className="absolute -top-16 -left-10 h-44 w-44 rounded-full bg-white/5"
            />
            <span
              aria-hidden="true"
              className="absolute -right-14 -bottom-14 h-52 w-52 rounded-full bg-[#f6c75a]/15 md:h-64 md:w-64"
            />
            <img
              alt=""
              className="plate-turn absolute top-1/2 -right-8 h-40 w-40 -translate-y-1/2 rounded-full border-4 border-white/20 object-cover shadow-elevated md:-right-6 md:h-52 md:w-52"
              src={HERO_IMAGE}
            />
            <div className="relative max-w-[62%] px-5 py-6 text-white md:max-w-[60%] md:px-7 md:py-9">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#f6c75a] uppercase">
                Ayubowan · {greeting}
              </p>
              <h1
                className="mt-1.5 font-display text-[1.9rem]! leading-tight font-semibold text-white!"
                id="home-title"
              >
                {greetingName ? `Welcome, ${greetingName}` : 'Welcome'}
              </h1>
              <p className="mt-2 text-sm leading-[1.5] text-white/85">
                Discover Sri Lankan recipes from the ingredients you have.
              </p>
              {recipeTotal !== null && recipeTotal > 0 && (
                <p className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-full bg-white/15 px-2.5 py-1">
                    {recipeTotal} recipes
                  </span>
                  {categories.length > 0 && (
                    <span className="rounded-full bg-white/15 px-2.5 py-1">
                      {categories.length} categories
                    </span>
                  )}
                </p>
              )}
              <button
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-forest-green shadow-card transition-transform hover:-translate-y-0.5"
                onClick={() => navigate('/search')}
                type="button"
              >
                <ChefHat aria-hidden="true" size={16} />
                Browse recipes
              </button>
            </div>
          </section>

          <form
            className="rise-in mt-4"
            onSubmit={handleSearch}
            role="search"
            style={{ '--rise-delay': '80ms' } as CSSProperties}
          >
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

          <div className="stagger-children mt-4 grid grid-cols-2 gap-3">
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

          <div className="stagger-children mt-3 grid grid-cols-3 gap-3">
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
                className="stagger-children mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-3"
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

      {quick.length >= 2 && (
        <section aria-labelledby="quick-title" className="mt-8 lg:mt-12">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold" id="quick-title">
                Ready in {QUICK_MAX_MINUTES} minutes
              </h2>
              <p className="mt-0.5 text-xs text-secondary-text">
                Quick dishes for a busy day
              </p>
            </div>
          </div>
          <ul
            aria-label="Quick recipes"
            className="stagger-children -mx-[var(--spacing-page)] mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[var(--spacing-page)] pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0"
          >
            {quick.map((recipe) => {
              const photo = recipeImage(recipe)
              return (
                <li className="w-[150px] shrink-0 snap-start md:w-auto" key={recipe.id}>
                  <button
                    className="group relative flex h-[180px] w-full items-end overflow-hidden rounded-2xl bg-sage text-left shadow-card"
                    onClick={() => navigate(`/recipes/${recipe.id}`)}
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
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
                    />
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-dark-text">
                      <Clock aria-hidden="true" size={11} />
                      {recipeDurationLabel(recipe.durationMinutes)}
                    </span>
                    <span className="relative w-full p-3 font-display text-sm leading-snug font-semibold text-white">
                      <span className="line-clamp-3">{recipe.name}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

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
          <div className="stagger-children mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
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
