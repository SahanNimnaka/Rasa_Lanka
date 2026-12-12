import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import { COOKING_FLOW_STORAGE_KEY } from '../../context/cookingFlowStore'
import { recipeDetailDto, resourceEnvelope } from '../../test/queryFixtures'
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
import {
  COOKING_CHECKLIST_KEY_PREFIX,
  CookingInstructionsScreen,
} from './CookingInstructionsScreen'

const PATH = '/cooking/:recipeId'

const threeSteps: RecipeDetailDto = {
  ...recipeDetailDto,
  instructions: [
    { id: 4, step: 3, text: 'Add coconut milk.' },
    { id: 2, step: 1, text: 'Wash the lentils.' },
    { id: 3, step: 2, text: 'Simmer until tender.' },
  ],
}

function serveRecipe(detail: RecipeDetailDto = threeSteps) {
  const calls: InternalAxiosRequestConfig[] = []
  setApiAdapter(async (config) => {
    calls.push(config)
    if (config.url === `/recipes/${detail.id}`) {
      return makeAxiosResponse(config, resourceEnvelope(detail))
    }
    throw makeAxiosError(config, 404, 'not_found', 'Not found.')
  })
  return calls
}

function renderScreen(path = '/cooking/11') {
  return renderPage(<CookingInstructionsScreen />, {
    path: PATH,
    initialEntries: [path],
  })
}

function storedStepIndex(): number {
  return JSON.parse(sessionStorage.getItem(COOKING_FLOW_STORAGE_KEY) ?? '{}')
    .stepIndex
}

describe('CookingInstructionsScreen', () => {
  it('lists API steps in step order with progress', async () => {
    serveRecipe()
    renderScreen()

    const steps = await screen.findByRole('list', { name: 'Cooking steps' })
    const cards = within(steps).getAllByRole('article')
    expect(cards.map((card) => card.getAttribute('aria-label'))).toEqual([
      'Step 1: Wash the lentils.',
      'Step 2: Simmer until tender.',
      'Step 3: Add coconut milk.',
    ])
    expect(cards[0]).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Cooking progress' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    )
  })

  it('moves between steps, persists progress and completes the recipe', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderScreen()

    await screen.findByText('Step 1 of 3')
    expect(screen.getByRole('button', { name: 'Previous step' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Next step' }))
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
    expect(storedStepIndex()).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Previous step' }))
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next step' }))
    await user.click(screen.getByRole('button', { name: 'Next step' }))
    await user.click(screen.getByRole('button', { name: 'Finish recipe' }))

    expect(screen.getByText('All steps complete')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recipe complete!' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Start again' }))
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
  })

  it('resumes from the stored step for the same recipe', async () => {
    seedCookingFlow({ selectedRecipeId: '11', stepIndex: 2 })
    serveRecipe()
    renderScreen()

    expect(await screen.findByText('Step 3 of 3')).toBeInTheDocument()
  })

  it('resets progress when a different recipe is opened', async () => {
    seedCookingFlow({ selectedRecipeId: '99', stepIndex: 2 })
    serveRecipe()
    renderScreen()

    expect(await screen.findByText('Step 1 of 3')).toBeInTheDocument()
    await waitFor(() => expect(storedStepIndex()).toBe(0))
  })

  it('clamps an out-of-range stored step', async () => {
    seedCookingFlow({ selectedRecipeId: '11', stepIndex: 40 })
    serveRecipe()
    renderScreen()

    expect(await screen.findByText('Step 3 of 3')).toBeInTheDocument()
    await waitFor(() => expect(storedStepIndex()).toBe(2))
  })

  it('keeps an ingredient checklist for the session', async () => {
    seedCookingFlow({ selectedRecipeId: '11', ingredients: [selectedIngredient()] })
    serveRecipe()
    const user = userEvent.setup()
    const { unmount } = renderScreen()

    await user.click(await screen.findByRole('tab', { name: 'Ingredients' }))
    expect(screen.getByText(/estimated\s+for your household/)).toBeInTheDocument()
    expect(screen.getByText('You have: 250 g')).toBeInTheDocument()

    const lentils = screen.getByRole('button', { name: /Red lentils/ })
    expect(lentils).toHaveAttribute('aria-pressed', 'false')
    await user.click(lentils)
    expect(lentils).toHaveAttribute('aria-pressed', 'true')
    expect(
      JSON.parse(sessionStorage.getItem(`${COOKING_CHECKLIST_KEY_PREFIX}11`) ?? '[]'),
    ).toEqual(['67'])

    unmount()
    renderScreen()
    await user.click(await screen.findByRole('tab', { name: 'Ingredients' }))
    expect(screen.getByRole('button', { name: /Red lentils/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('shows the honest video placeholder', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('tab', { name: 'Video' }))
    expect(screen.getByText('Video not available yet')).toBeInTheDocument()
  })

  it('handles a recipe without instructions', async () => {
    serveRecipe({ ...recipeDetailDto, instructions: [] })
    renderScreen()

    expect(
      await screen.findByText('No cooking instructions are provided for this recipe.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('opens cooking guidance from the header', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Guidance' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/cooking/11/guidance')
  })

  it('shows unavailable recipes without a retry', async () => {
    serveRecipe()
    renderScreen('/cooking/404')

    expect(
      await screen.findByRole('heading', { name: 'Recipe not available' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })

  it('retries after a server error', async () => {
    let failures = 1
    setApiAdapter(async (config) => {
      if (failures-- > 0) {
        throw makeAxiosError(config, 500, 'internal_error', 'Server problem.')
      }
      return makeAxiosResponse(config, resourceEnvelope(threeSteps))
    })
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('Server problem.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Step 1 of 3')).toBeInTheDocument()
  })

  it('rejects an invalid recipe ID without calling the API', () => {
    const calls = serveRecipe()
    renderScreen('/cooking/not-a-number')

    expect(screen.getByRole('heading', { name: 'Recipe not found' })).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })
})
