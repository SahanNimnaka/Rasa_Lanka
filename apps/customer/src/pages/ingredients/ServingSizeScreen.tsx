import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { clampServings, useCookingFlow } from '../../context/cookingFlowStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { cn } from '../../utils/cn'

interface ServingSizeRouteState {
  servings?: number
}

const QUICK_SERVINGS = [1, 2, 3, 4, 5, 6] as const

export function ServingSizeScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const goBack = useNavigateBack('/ingredients/quantities')
  const flow = useCookingFlow()

  const routeServings = (location.state as ServingSizeRouteState | null)
    ?.servings

  const [servings, setServings] = useState<number>(() =>
    clampServings(routeServings ?? flow.servings),
  )

  function updateServings(next: number) {
    const clamped = clampServings(next)
    setServings(clamped)
    flow.setServings(clamped)
  }

  function handleFindRecipes() {
    flow.setServings(servings)
    navigate('/recipes/recommendations', {
      state: { servings, ingredients: flow.ingredients },
    })
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="serving-size-title">
      <ScreenHeader className="pt-[53px]" onBack={goBack} />

      <section className="text-center lg:mx-auto lg:max-w-3xl">
        <h1
          className="font-display text-[1.8rem] leading-tight"
          id="serving-size-title"
        >
          Serving Size
        </h1>

        <div className="mt-[59px] flex justify-center">
          <img
            alt=""
            aria-hidden="true"
            className="h-[140px] w-[240px] rounded-[50%] object-cover"
            src="/images/recipes/dhal-curry.jpg"
          />
        </div>

        <h2 className="mx-auto mt-[68px] max-w-[260px] font-display text-[1.55rem] leading-[1.45]">
          How many people are
          <br />
          you cooking for?
        </h2>

        <div className="mt-[34px] grid w-[210px] grid-cols-[46px_1fr_46px] items-center justify-center">
          <Button
            aria-label="Decrease servings"
            className="h-[46px] w-[46px] rounded-full border border-light-border bg-white p-0 shadow-none"
            disabled={servings <= 1}
            onClick={() => updateServings(servings - 1)}
            size="sm"
            variant="ghost"
          >
            <Minus aria-hidden="true" size={20} />
          </Button>
          <div aria-live="polite">
            <p
              className="serving-count text-[2.75rem] leading-none"
              data-testid="serving-count"
            >
              {servings}
            </p>
            <p className="mt-1.5 text-xs text-secondary-text">servings</p>
          </div>
          <Button
            aria-label="Increase servings"
            className="h-[46px] w-[46px] rounded-full border border-light-border bg-white p-0 shadow-none"
            disabled={servings >= 20}
            onClick={() => updateServings(servings + 1)}
            size="sm"
            variant="ghost"
          >
            <Plus aria-hidden="true" size={20} />
          </Button>
        </div>

        <div className="mt-10 text-left">
          <h3 className="font-display text-sm font-semibold">
            Quick selection
          </h3>
          <div className="mt-4 grid grid-cols-6 gap-2">
            {QUICK_SERVINGS.map((option) => {
              const isSelected = option === servings
              return (
                <button
                  aria-label={
                    option === 6
                      ? 'Select 6 or more servings'
                      : `Select ${option} ${option === 1 ? 'serving' : 'servings'}`
                  }
                  aria-pressed={isSelected}
                  className={cn(
                    'h-[42px] rounded-control border text-sm font-semibold transition-colors',
                    isSelected
                      ? 'border-sage bg-sage text-forest-green'
                      : 'border-light-border bg-white text-dark-text hover:bg-warm-cream',
                  )}
                  key={option}
                  onClick={() => updateServings(option)}
                  type="button"
                >
                  {option === 6 ? '6+' : option}
                </button>
              )
            })}
          </div>
        </div>

        <Button
          className="mt-[45px] h-12 w-full text-sm"
          onClick={handleFindRecipes}
          size="lg"
        >
          Find Recipes
        </Button>
      </section>
    </MobileScreen>
  )
}
