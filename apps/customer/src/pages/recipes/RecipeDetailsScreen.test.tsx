import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import {
  itemEnvelope,
  laravelPage,
  paginatedEnvelope,
  ingredientNutritionDto,
  recipeDetailDto,
  recipeNutritionDto,
  resourceEnvelope,
  savedRecipeDto,
} from '../../test/queryFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import {
  guestAuth,
  renderPage,
  seedCookingFlow,
  selectedIngredient,
} from '../../test/pageTestUtils'
import type { RecipeDetailDto } from '../../types/apiRecipes'
import { RecipeDetailsScreen } from './RecipeDetailsScreen'

const PATH = '/recipes/:recipeId'

function serveRecipe(
  detail: RecipeDetailDto = recipeDetailDto,
  savedIds: number[] = [],
  calls: InternalAxiosRequestConfig[] = [],
) {
  setApiAdapter(async (config) => {
    calls.push(config)
    if (config.url === `/recipes/${detail.id}` && config.method === 'get') {
      return makeAxiosResponse(config, resourceEnvelope(detail))
    }
    if (config.url === '/saved-recipes' && config.method === 'get') {
      return makeAxiosResponse(
        config,
        paginatedEnvelope(savedIds.map((id) => ({ ...savedRecipeDto, id }))),
      )
    }
    if (config.url === '/saved-recipes' && config.method === 'post') {
      return makeAxiosResponse(config, itemEnvelope(savedRecipeDto), 201)
    }
    if (config.url?.startsWith('/saved-recipes/') && config.method === 'delete') {
      return makeAxiosResponse(config, itemEnvelope(null))
    }
    throw makeAxiosError(config, 404, 'not_found', 'Not found.')
  })
  return calls
}

function renderDetails(path = '/recipes/11', auth = {}) {
  return renderPage(<RecipeDetailsScreen />, {
    path: PATH,
    initialEntries: [path],
    auth,
  })
}

describe('RecipeDetailsScreen', () => {
  it('renders the real recipe contract with estimated amounts beside the original', async () => {
    serveRecipe()
    renderDetails()

    expect(
      await screen.findByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Parippu' })).toBeInTheDocument()
    expect(screen.getByText('Serves 4')).toBeInTheDocument()
    expect(screen.getByText('35 min total')).toBeInTheDocument()
    expect(screen.getByText('10 min')).toBeInTheDocument()
    expect(screen.getAllByText('as stated in the source').length).toBeGreaterThan(0)
    expect(screen.getByText('35 min')).toBeInTheDocument()
    expect(screen.getByText('derived from the source')).toBeInTheDocument()

    const list = screen.getByRole('list', { name: 'Recipe ingredients' })
    expect(within(list).getByText('Red lentils')).toBeInTheDocument()
    // Default household: 2 adults, so a recipe for 4 is halved.
    expect(within(list).getByText('100 g')).toHaveTextContent('≈ About 100 g')
    expect(within(list).getByText('Recipe: 200 g')).toBeInTheDocument()
    expect(within(list).getByText('Catalogue: Red lentils (masoor dhal)')).toBeInTheDocument()
    expect(within(list).getByText('washed')).toBeInTheDocument()
    // Unparsed amounts are never scaled.
    expect(within(list).getByText('1 cup')).toBeInTheDocument()
    expect(within(list).getByText('As written')).toBeInTheDocument()
    expect(screen.getByTestId('portion-estimate-note')).toHaveTextContent(
      'Amounts estimated for 2 adults, about 2 adult portions. Original recipe: Serves 4.',
    )

    expect(screen.getByText('Family recipe book')).toBeInTheDocument()
    expect(screen.queryByText(/rating|reviews|popular/i)).not.toBeInTheDocument()
  })

  it('shows instructions and an honest video tab', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderDetails()

    await user.click(await screen.findByRole('tab', { name: 'Instructions' }))
    const steps = screen.getByRole('list', { name: 'Cooking instructions' })
    expect(within(steps).getAllByRole('listitem')).toHaveLength(2)
    expect(within(steps).getByText('Wash the lentils.')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Video' }))
    expect(screen.getByText('Video not available yet')).toBeInTheDocument()
  })

  it('opens the details tab from router state', async () => {
    serveRecipe()
    renderPage(<RecipeDetailsScreen />, {
      path: PATH,
      initialEntries: [{ pathname: '/recipes/11', state: { tab: 'instructions' } }],
    })

    expect(
      await screen.findByRole('list', { name: 'Cooking instructions' }),
    ).toBeInTheDocument()
  })

  it('compares the recipe with the customer ingredients and scales for the head count', async () => {
    seedCookingFlow({ ingredients: [selectedIngredient()], servings: 6 })
    serveRecipe()
    renderDetails()

    expect(
      await screen.findByText('You have 1 of 2 listed ingredients.'),
    ).toBeInTheDocument()
    expect(screen.getByText('You have: 250 g')).toBeInTheDocument()
    expect(screen.getByTestId('portion-estimate-note')).toHaveTextContent(
      'Amounts estimated for 6 adults, about 6 adult portions. Original recipe: Serves 4.',
    )
    expect(screen.getByText('300 g')).toHaveTextContent('≈ About 300 g')
    expect(screen.getByText('Recipe: 200 g')).toBeInTheDocument()
  })

  it('lets the cook change the household by age and re-estimates the amounts', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderDetails()

    await user.click(
      await screen.findByRole('button', { name: /Change who you.re cooking for/ }),
    )
    await user.click(screen.getByRole('button', { name: 'More small kids' }))
    await user.click(screen.getByRole('button', { name: 'More kids' }))
    await user.click(screen.getByRole('button', { name: 'Update amounts' }))

    // 2 adults + 1 kid (0.77) + 1 small kid (0.46) = 3.23 adult portions.
    const note = screen.getByTestId('portion-estimate-note')
    expect(note).toHaveTextContent('Amounts estimated for 2 adults, 1 kid, 1 small kid, about 3.2 adult portions.')
    expect(note).toHaveTextContent('Consider using less chilli and pepper.')
    expect(note).toHaveTextContent('have not been reviewed by a nutritionist')
    expect(screen.getByText('160 g')).toHaveTextContent('≈ About 160 g')
  })

  it('shows amounts as written when the recipe has no serving count', async () => {
    serveRecipe({ ...recipeDetailDto, base_servings: null, servings_label: null, yield_basis: null })
    renderDetails()

    expect(await screen.findByTestId('portion-estimate-note')).toHaveTextContent(
      'This recipe does not say how many it serves, so amounts are shown as written',
    )
    expect(screen.getByText('200 g')).toBeInTheDocument()
  })

  it('starts cooking and records the selected recipe', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderDetails()

    await user.click(await screen.findByRole('button', { name: 'Start Cooking' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/cooking/11')
  })

  it('offers to resume a cooking session in progress', async () => {
    seedCookingFlow({ selectedRecipeId: '11', stepIndex: 1 })
    serveRecipe()
    renderDetails()

    expect(
      await screen.findByRole('button', { name: 'Resume Cooking (step 2)' }),
    ).toBeInTheDocument()
  })

  it('disables cooking mode when the recipe has no instructions', async () => {
    serveRecipe({ ...recipeDetailDto, instructions: [] })
    renderDetails()

    expect(await screen.findByRole('button', { name: 'Start Cooking' })).toBeDisabled()
    expect(screen.getByText(/Cooking mode needs written instructions/)).toBeInTheDocument()
  })

  it('shows placeholders when optional fields are missing', async () => {
    serveRecipe({
      ...recipeDetailDto,
      servings_label: null,
      base_servings: null,
      total_minutes: null,
      ingredients: [],
      sources: [],
    })
    renderDetails()

    expect(await screen.findByText('Total time not provided')).toBeInTheDocument()
    expect(screen.getByText('Yield not provided')).toBeInTheDocument()
    expect(screen.getByText('No ingredients are listed for this recipe.')).toBeInTheDocument()
    expect(screen.getByText('No recipe sources are listed.')).toBeInTheDocument()
  })

  it('treats a missing or unpublished recipe as unavailable', async () => {
    serveRecipe()
    renderDetails('/recipes/999')

    expect(
      await screen.findByRole('heading', { name: 'Recipe not available' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Browse recipes' })).toBeInTheDocument()
  })

  it('rejects an invalid recipe ID without calling the API', async () => {
    const calls = serveRecipe()
    renderDetails('/recipes/abc', guestAuth)

    expect(screen.getByRole('heading', { name: 'Recipe not found' })).toBeInTheDocument()
    expect(calls.filter((call) => call.url?.startsWith('/recipes'))).toHaveLength(0)
  })

  it('shows a retryable error for server failures', async () => {
    let failures = 1
    setApiAdapter(async (config) => {
      if (config.url === '/recipes/11') {
        if (failures-- > 0) {
          throw makeAxiosError(config, 500, 'internal_error', 'Server problem.')
        }
        return makeAxiosResponse(config, resourceEnvelope(recipeDetailDto))
      }
      return makeAxiosResponse(config, paginatedEnvelope([]))
    })
    const user = userEvent.setup()
    renderDetails()

    expect(await screen.findByText('Server problem.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      await screen.findByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).toBeInTheDocument()
  })

  it('saves and removes the recipe through the API', async () => {
    const calls = serveRecipe()
    const user = userEvent.setup()
    renderDetails()

    await user.click(
      await screen.findByRole('button', { name: 'Save Sri Lankan Parippu Curry' }),
    )
    await waitFor(() =>
      expect(
        calls.some((call) => call.method === 'post' && call.url === '/saved-recipes'),
      ).toBe(true),
    )
    const post = calls.find((call) => call.method === 'post')!
    expect(JSON.parse(String(post.data))).toEqual({ recipe_id: 11 })
    expect(await screen.findByText('Sri Lankan Parippu Curry saved.')).toBeInTheDocument()
  })

  it('shows an already saved recipe as saved', async () => {
    serveRecipe(recipeDetailDto, [11])
    renderDetails()

    const button = await screen.findByRole('button', {
      name: 'Remove Sri Lankan Parippu Curry from saved recipes',
    })
    expect(button).toHaveAttribute('aria-pressed', 'true')
  })

  it('sends guests to login when they try to save', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderDetails('/recipes/11', guestAuth)

    await user.click(
      await screen.findByRole('button', { name: 'Save Sri Lankan Parippu Curry' }),
    )
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('links the category chip to the filtered search', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderDetails()

    await user.click(await screen.findByRole('button', { name: 'Parippu' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/search?category=parippu')
  })
})

describe('RecipeDetailsScreen ingredient details', () => {
  function serveWithIngredient(calls: InternalAxiosRequestConfig[] = []) {
    setApiAdapter(async (config) => {
      calls.push(config)
      if (config.url === `/recipes/${recipeDetailDto.id}`) {
        return makeAxiosResponse(config, resourceEnvelope(recipeDetailDto))
      }
      if (config.url === '/ingredients/81') {
        return makeAxiosResponse(
          config,
          resourceEnvelope({
            id: 81,
            canonical_name: 'Red lentils (masoor dhal)',
            normalized_name: 'red lentils',
            description: 'Split red lentils that cook down quickly.',
            status: 'active',
          }),
        )
      }
      if (config.url === '/recipes') {
        return makeAxiosResponse(
          config,
          laravelPage([
            { ...recipeDetailDto, id: recipeDetailDto.id },
            { ...recipeDetailDto, id: 31, name: 'Dhal with Maldive Fish and Temper' },
          ]),
        )
      }
      return makeAxiosResponse(config, paginatedEnvelope([]))
    })
    return calls
  }

  it('opens a sheet with the amount, description and other recipes', async () => {
    const calls = serveWithIngredient()
    const user = userEvent.setup()
    renderDetails()

    const list = await screen.findByRole('list', { name: 'Recipe ingredients' })
    await user.click(within(list).getByRole('button', { name: /Details for Red lentils/ }))

    const sheet = await screen.findByRole('dialog', { name: 'Red lentils' })
    expect(within(sheet).getByText('200 g')).toBeInTheDocument()
    expect(within(sheet).getByText('washed')).toBeInTheDocument()
    expect(
      await within(sheet).findByText('Split red lentils that cook down quickly.'),
    ).toBeInTheDocument()
    expect(
      await within(sheet).findByRole('button', { name: /Dhal with Maldive Fish and Temper/ }),
    ).toBeInTheDocument()
    // The recipe being viewed is not suggested again.
    expect(within(sheet).queryByRole('button', { name: /^Sri Lankan Parippu Curry/ })).not.toBeInTheDocument()
    expect(calls.find((call) => call.url === '/recipes')?.params).toMatchObject({ ingredient: 81 })

    await user.click(within(sheet).getByRole('button', { name: /Dhal with Maldive Fish/ }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/recipes/31')
  })

  it('shows nutrition for the recipe and for a tapped ingredient', async () => {
    const [lentils, ...others] = recipeDetailDto.ingredients
    setApiAdapter(async (config) =>
      config.url === `/recipes/${recipeDetailDto.id}`
        ? makeAxiosResponse(
            config,
            resourceEnvelope({
              ...recipeDetailDto,
              nutrition: recipeNutritionDto,
              ingredients: [
                {
                  ...lentils,
                  ingredient: { ...lentils.ingredient!, description: 'Small split lentils.', nutrition: ingredientNutritionDto },
                },
                ...others,
              ],
            }),
          )
        : makeAxiosResponse(config, paginatedEnvelope([])),
    )
    const user = userEvent.setup()
    renderDetails()

    const panel = await screen.findByRole('region', { name: 'Nutrition' })
    expect(within(panel).getByText('Per serving')).toBeInTheDocument()
    expect(within(panel).getByText('565 kcal')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Details for Red lentils/ }))
    const sheet = await screen.findByRole('dialog', { name: 'Red lentils' })
    expect(within(sheet).getByText('Small split lentils.')).toBeInTheDocument()
    expect(within(sheet).getByText('Per 100 g')).toBeInTheDocument()
    expect(within(sheet).getByText('339 kcal')).toBeInTheDocument()
  })

  it('closes with Escape and does not look up uncatalogued ingredients', async () => {
    const calls = serveWithIngredient()
    const user = userEvent.setup()
    renderDetails()

    const list = await screen.findByRole('list', { name: 'Recipe ingredients' })
    await user.click(within(list).getByRole('button', { name: /Details for Coconut milk/ }))
    const sheet = await screen.findByRole('dialog', { name: 'Coconut milk' })
    expect(within(sheet).getByText('1 cup')).toBeInTheDocument()
    expect(within(sheet).queryByText(/More recipes with/)).not.toBeInTheDocument()
    expect(calls.some((call) => call.url?.startsWith('/ingredients/'))).toBe(false)

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens the same sheet from the ingredient photo strip', async () => {
    serveWithIngredient()
    const user = userEvent.setup()
    renderDetails()

    const strip = await screen.findByRole('region', { name: /What you.ll need/ })
    await user.click(within(strip).getByRole('button', { name: 'Coconut milk' }))
    expect(await screen.findByRole('dialog', { name: 'Coconut milk' })).toBeInTheDocument()
  })
})
