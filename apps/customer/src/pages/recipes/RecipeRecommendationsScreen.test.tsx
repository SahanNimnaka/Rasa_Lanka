import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import {
  canonicalCategoryDtos,
  laravelPage,
  paginatedEnvelope,
  recipeDetailDto,
  recipeSummaryDto,
  resourceEnvelope,
} from '../../test/queryFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import {
  renderPage,
  seedCookingFlow,
  selectedIngredient,
} from '../../test/pageTestUtils'
import type { RecipeDetailDto } from '../../types/apiRecipes'
import { RecipeRecommendationsScreen } from './RecipeRecommendationsScreen'

/** A second recipe that uses none of the customer's ingredients. */
const potato: RecipeDetailDto = {
  ...recipeDetailDto,
  id: 12,
  name: 'Ala Thel Dala',
  category: canonicalCategoryDtos[4],
  total_minutes: 20,
  ingredients: [
    {
      ...recipeDetailDto.ingredients[1],
      id: 90,
      name: 'Potatoes',
      ingredient: { id: 95, name: 'Potato' },
    },
  ],
}

const details: Record<string, RecipeDetailDto> = {
  '/recipes/11': recipeDetailDto,
  '/recipes/12': potato,
}

function serve(options: { failList?: number; recipes?: RecipeDetailDto[] } = {}) {
  const calls: InternalAxiosRequestConfig[] = []
  let failures = options.failList ?? 0
  const recipes = options.recipes ?? [recipeDetailDto, potato]
  setApiAdapter(async (config) => {
    calls.push(config)
    if (config.url === '/recipes') {
      if (failures-- > 0) {
        throw makeAxiosError(config, 500, 'internal_error', 'Catalogue offline.')
      }
      return makeAxiosResponse(
        config,
        laravelPage(recipes.map(({ id, name, category, total_minutes }) => ({
          ...recipeSummaryDto,
          id,
          name,
          category,
          total_minutes,
        }))),
      )
    }
    const detail = config.url ? details[config.url] : undefined
    if (detail) {
      return makeAxiosResponse(config, resourceEnvelope(detail))
    }
    return makeAxiosResponse(config, paginatedEnvelope([]))
  })
  return calls
}

function renderScreen() {
  return renderPage(<RecipeRecommendationsScreen />, {
    path: '/recipes/recommendations',
  })
}

function cardNames(): string[] {
  return screen
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent ?? '')
}

describe('RecipeRecommendationsScreen', () => {
  it('ranks published recipes by how many listed ingredients were selected', async () => {
    seedCookingFlow({ ingredients: [selectedIngredient()], servings: 3 })
    const calls = serve()
    renderScreen()

    expect(
      await screen.findByText('Parippu · 1 of 2 ingredients'),
    ).toBeInTheDocument()
    expect(screen.getByText('Potato · 0 of 1 ingredient')).toBeInTheDocument()
    expect(cardNames()).toEqual(['Sri Lankan Parippu Curry', 'Ala Thel Dala'])
    expect(
      screen.getByText(/Matched against 1 selected ingredient · cooking for 3 people/),
    ).toBeInTheDocument()
    expect(screen.getByText(/This is not an AI recommendation/)).toBeInTheDocument()
    expect(calls.find((call) => call.url === '/recipes')?.params).toEqual({
      page: 1,
      per_page: 100,
    })
  })

  it('shows every published recipe by name when nothing is selected', async () => {
    const calls = serve()
    const user = userEvent.setup()
    renderScreen()

    await screen.findByRole('heading', { name: 'Ala Thel Dala' })
    expect(cardNames()).toEqual(['Ala Thel Dala', 'Sri Lankan Parippu Curry'])
    expect(
      screen.getByText('No ingredients selected — showing all published recipes.'),
    ).toBeInTheDocument()
    // Ingredient details are only fetched to compare a selection.
    expect(calls.filter((call) => call.url?.startsWith('/recipes/'))).toHaveLength(0)
    expect(screen.getByRole('option', { name: 'Best match' })).toBeDisabled()
    expect(screen.getByLabelText(/High match/)).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Choose your ingredients' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/ingredients/recognition')
  })

  it('sorts by total time and filters quick recipes', async () => {
    serve()
    const user = userEvent.setup()
    renderScreen()

    await screen.findByRole('heading', { name: 'Ala Thel Dala' })
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort recipes' }), 'prep-time')
    expect(cardNames()).toEqual(['Ala Thel Dala', 'Sri Lankan Parippu Curry'])

    await user.click(screen.getByLabelText('Under 30 minutes total'))
    expect(cardNames()).toEqual(['Ala Thel Dala'])
  })

  it('explains when filters remove every recipe', async () => {
    seedCookingFlow({ ingredients: [selectedIngredient({ id: '500', name: 'Durian' })] })
    serve()
    const user = userEvent.setup()
    renderScreen()

    await screen.findByText('Parippu · 0 of 2 ingredients')
    await user.click(screen.getByLabelText(/High match/))
    expect(screen.getByRole('heading', { name: 'No matching recipes' })).toBeInTheDocument()

    const empty = screen.getByRole('heading', { name: 'No matching recipes' }).parentElement!
    await user.click(within(empty).getByRole('button', { name: 'Clear filters' }))
    expect(cardNames()).toHaveLength(2)
  })

  it('reports an empty catalogue honestly', async () => {
    serve({ recipes: [] })
    renderScreen()

    expect(
      await screen.findByRole('heading', { name: 'No published recipes yet' }),
    ).toBeInTheDocument()
  })

  it('shows an error and retries', async () => {
    serve({ failList: 1 })
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('Catalogue offline.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Ala Thel Dala' })).toBeInTheDocument()
  })

  it('selects a recipe and opens its details', async () => {
    serve()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('heading', { name: 'Ala Thel Dala' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/recipes/12')
    await waitFor(() =>
      expect(
        JSON.parse(sessionStorage.getItem('rasalanka.cooking-flow.v1') ?? '{}')
          .selectedRecipeId,
      ).toBe('12'),
    )
  })
})
