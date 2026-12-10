import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import { recipeDetailDto, resourceEnvelope } from '../../test/queryFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { renderPage } from '../../test/pageTestUtils'
import { CookingGuidanceScreen } from './CookingGuidanceScreen'

const PATH = '/cooking/:recipeId/guidance'

function serveRecipe() {
  const calls: InternalAxiosRequestConfig[] = []
  setApiAdapter(async (config) => {
    calls.push(config)
    if (config.url === '/recipes/11') {
      return makeAxiosResponse(config, resourceEnvelope(recipeDetailDto))
    }
    throw makeAxiosError(config, 404, 'not_found', 'Not found.')
  })
  return calls
}

function renderScreen(path = '/cooking/11/guidance') {
  return renderPage(<CookingGuidanceScreen />, { path: PATH, initialEntries: [path] })
}

describe('CookingGuidanceScreen', () => {
  it('shows the API overview and an honest media placeholder', async () => {
    serveRecipe()
    renderScreen()

    expect(
      await screen.findByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Video not available yet')).toBeInTheDocument()
    expect(screen.getByText('A coconut milk dhal curry.')).toBeInTheDocument()
    expect(screen.getByText('10 min')).toBeInTheDocument()
    expect(screen.getByText('25 min')).toBeInTheDocument()
    expect(screen.getByText('35 min')).toBeInTheDocument()
    expect(screen.getByText('2 steps')).toBeInTheDocument()
  })

  it('opens the step-by-step instructions', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderScreen()

    await user.click(
      await screen.findByRole('button', { name: 'Go to step-by-step instructions' }),
    )
    expect(screen.getByTestId('location')).toHaveTextContent('/cooking/11')
  })

  it('sends other tabs back to the recipe details', async () => {
    serveRecipe()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('tab', { name: 'Ingredients' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/recipes/11')
  })

  it('retries after a server error', async () => {
    let failures = 1
    setApiAdapter(async (config) => {
      if (failures-- > 0) {
        throw makeAxiosError(config, 500, 'internal_error', 'Server problem.')
      }
      return makeAxiosResponse(config, resourceEnvelope(recipeDetailDto))
    })
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('Server problem.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Cooking Guidance')).toBeInTheDocument()
  })

  it('shows unavailable recipes', async () => {
    serveRecipe()
    renderScreen('/cooking/404/guidance')

    expect(
      await screen.findByRole('heading', { name: 'Recipe not available' }),
    ).toBeInTheDocument()
  })

  it('rejects an invalid recipe ID without calling the API', () => {
    const calls = serveRecipe()
    renderScreen('/cooking/abc/guidance')

    expect(screen.getByRole('heading', { name: 'Recipe not found' })).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })
})
