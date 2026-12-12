import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { HouseholdPicker } from '../../components/servings/HouseholdPicker'
import { Button } from '../../components/ui/Button'
import { clampServings, useCookingFlow } from '../../context/cookingFlowStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import {
  householdFromServings,
  householdSize,
  type Household,
} from '../../services/servingService'
import { recipeImageForName } from '../../utils/recipePresentation'

interface ServingSizeRouteState {
  servings?: number
}

const DHAL_CURRY_IMAGE = recipeImageForName('Dhal Curry') ?? undefined

export function ServingSizeScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const goBack = useNavigateBack('/ingredients/quantities')
  const flow = useCookingFlow()

  const routeServings = (location.state as ServingSizeRouteState | null)
    ?.servings
  const [household, setHousehold] = useState<Household>(() =>
    // A head count passed in (older links) only replaces the saved household when it differs.
    routeServings === undefined ||
    clampServings(routeServings) === householdSize(flow.household)
      ? flow.household
      : householdFromServings(clampServings(routeServings)),
  )

  function updateHousehold(next: Household) {
    setHousehold(next)
    flow.setHousehold(next)
  }

  function handleFindRecipes() {
    flow.setHousehold(household)
    navigate('/recipes/recommendations', {
      state: { servings: householdSize(household), ingredients: flow.ingredients },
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

        <div className="mt-6 flex justify-center">
          <img
            alt=""
            aria-hidden="true"
            className="h-[110px] w-[200px] rounded-[50%] object-cover"
            src={DHAL_CURRY_IMAGE}
          />
        </div>

        <h2 className="mx-auto mt-8 max-w-[300px] font-display text-[1.45rem] leading-[1.4]">
          Who are you cooking for?
        </h2>
        <p className="mx-auto mt-2 max-w-[320px] text-sm text-secondary-text">
          Add everyone by age so we can estimate how much of each ingredient you need.
        </p>

        <HouseholdPicker
          className="mt-6"
          onChange={updateHousehold}
          value={household}
        />

        <Button
          className="mt-8 h-12 w-full text-sm"
          onClick={handleFindRecipes}
          size="lg"
        >
          Find Recipes
        </Button>
      </section>
    </MobileScreen>
  )
}
