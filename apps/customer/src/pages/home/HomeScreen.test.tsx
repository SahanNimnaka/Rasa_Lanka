import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import {
  canonicalCategoryDtos,
  laravelPage,
  paginatedEnvelope,
  recipeSummaryDto,
  resourceEnvelope,
} from '../../test/queryFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { guestAuth, renderPage } from '../../test/pageTestUtils'
import type { RecipeSummaryDto } from '../../types/apiRecipes'
import { HomeScreen } from './HomeScreen'

function serve(recipes: RecipeSummaryDto[] = [recipeSummaryDto], failRecipes = 0) {
  const calls: InternalAxiosRequestConfig[] = []
  let failures = failRecipes
  setApiAdapter(async (config) => {
    calls.push(config)
    if (config.url === '/categories') {
      return makeAxiosResponse(config, resourceEnvelope(canonicalCategoryDtos))
    }
    if (config.url === '/recipes') {
      if (failures-- > 0) {
        throw makeAxiosError(config, 500, 'internal_error', 'Recipes offline.')
      }
      return makeAxiosResponse(config, laravelPage(recipes))
    }
    return makeAxiosResponse(config, paginatedEnvelope([]))
  })
  return calls
}

function renderHome(auth = {}) {
  return renderPage(<HomeScreen />, { path: '/home', auth })
}

describe('HomeScreen', () => {
  it('greets the signed-in customer by first name', async () => {
    serve()
    renderHome()

    expect(screen.getByRole('heading', { name: 'Welcome, Sahan' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /notifications/i })).not.toBeInTheDocument()
  })

  it('greets guests without a name and offers login', async () => {
    serve()
    const user = userEvent.setup()
    renderHome(guestAuth)

    expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('loads recipes from the API with real metadata only', async () => {
    const calls = serve()
    renderHome()

    expect(
      await screen.findByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).toBeInTheDocument()
    expect(screen.getByText('35 min')).toBeInTheDocument()
    expect(calls.find((call) => call.url === '/recipes')?.params).toEqual({
      page: 1,
      per_page: 60,
    })
    expect(screen.queryByText(/popular|rating/i)).not.toBeInTheDocument()
  })

  it('searches recipes from the home screen', async () => {
    serve()
    const user = userEvent.setup()
    renderHome()

    await user.type(
      screen.getByRole('searchbox', { name: 'Search recipes by name' }),
      ' dhal curry {Enter}',
    )
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/search?q=dhal%20curry',
    )
  })

  it('browses the six canonical categories', async () => {
    serve()
    const user = userEvent.setup()
    renderHome()

    const list = await screen.findByRole('list', { name: 'Recipe categories' })
    expect(within(list).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Brinjal',
      'Chicken',
      'Jackfruit',
      'Parippu',
      'Potato',
      'Pumpkin',
    ])
    await user.click(within(list).getByRole('button', { name: 'Jackfruit' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/search?category=jackfruit')
  })

  it('shows an empty state when no recipes are published', async () => {
    serve([])
    renderHome()

    expect(await screen.findByText('No recipes are available yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'See all' })).not.toBeInTheDocument()
  })

  it('shows an error and retries', async () => {
    serve([recipeSummaryDto], 1)
    const user = userEvent.setup()
    renderHome()

    expect(await screen.findByText('Recipes offline.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      await screen.findByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).toBeInTheDocument()
  })

  it('opens recipe details using the backend ID', async () => {
    serve()
    const user = userEvent.setup()
    renderHome()

    await user.click(await screen.findByRole('button', { name: 'Sri Lankan Parippu Curry' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/recipes/11')
  })

  it.each([
    ['Scan Ingredients', '/ingredients/camera'],
    ['Upload Image', '/ingredients/upload'],
    ['Find Recipes', '/search'],
    ['Saved Recipes', '/saved'],
    ['History', '/history'],
  ])('navigates from %s', async (label, path) => {
    serve()
    const user = userEvent.setup()
    renderHome()

    await user.click(screen.getByRole('button', { name: new RegExp(`^${label}`) }))
    expect(screen.getByTestId('location')).toHaveTextContent(path)
  })
})
