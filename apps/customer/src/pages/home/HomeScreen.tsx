import {
  ArrowRight,
  Bell,
  Bookmark,
  Camera,
  Clock,
  ImageUp,
  UtensilsCrossed,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useRecipeCategories, useRecipes } from '../../hooks/queries'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { BottomNavigation } from '../../components/navigation/BottomNavigation'
import { RecipeCard } from '../../components/recipes/RecipeCard'
import { BrandLogo } from '../../components/BrandLogo'
import { Button } from '../../components/ui/Button'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import {
  recipeDurationLabel,
  recipeImageForName,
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

export function HomeScreen() {
  const navigate = useNavigate()
  const recipesQuery = useRecipes({ page: 1, per_page: 4, sort: 'name' })
  const categoriesQuery = useRecipeCategories({ page: 1, per_page: 100 })

  const recipes = recipesQuery.data?.data ?? []
  const categoryNames = new Map(
    (categoriesQuery.data?.data ?? []).map((category) => [
      category.id,
      category.name,
    ]),
  )

  return (
    <MobileScreen aria-labelledby="home-title" className="pb-28">
      <header className="flex min-h-14 items-center justify-between pt-[50px] md:justify-end md:pt-0">
        <BrandLogo
          imageAlt="RasaLanka logo"
          className="md:hidden"
          size="sm"
          src="/rasalanka-logo.png"
        />
        <Button
          aria-label="Notifications"
          className="h-10 w-10 rounded-full border border-light-border bg-white p-0 shadow-none"
          onClick={() => navigate('/notifications')}
          size="sm"
          variant="ghost"
        >
          <Bell aria-hidden="true" size={20} />
        </Button>
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-8 lg:items-start">
        <div>
          <section className="mt-[29px]">
            <h1
              className="font-display text-[1.8rem] leading-tight"
              id="home-title"
            >
              Welcome, Sahan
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
                    Use your camera to identify ingredients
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
          <section aria-labelledby="popular-title" className="mt-[39px]">
            <h2
              className="font-display text-lg font-semibold"
              id="popular-title"
            >
              Popular Sri Lankan Recipes
            </h2>

            {recipesQuery.isPending ? (
              <div className="mt-5">
                <LoadingIndicator label="Loading recipes..." />
              </div>
            ) : recipesQuery.isError ? (
              <div className="mt-4 rounded-card border border-light-border bg-white p-5 text-center">
                <h3 className="text-sm font-bold text-dark-text">
                  Recipes could not be loaded.
                </h3>
                <p className="mt-1 text-xs leading-5 text-secondary-text">
                  {recipesQuery.error?.message ??
                    'The recipe service is temporarily unavailable.'}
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
                  Check back after the recipe catalogue has been updated.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-[11px]">
                {recipes.slice(0, 2).map((recipe) => (
                  <RecipeCard
                    compact
                    duration={recipeDurationLabel(recipe.durationMinutes)}
                    image={recipeImageForName(recipe.name)}
                    key={recipe.id}
                    meta={
                      recipe.recipeCategory?.name ??
                      categoryNames.get(recipe.recipeCategoryId ?? '') ??
                      recipeMetaLabel(recipe)
                    }
                    name={recipe.name}
                    onSelect={() => navigate(`/recipes/${recipe.id}`)}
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
