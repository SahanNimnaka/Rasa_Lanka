import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import {
  canonicalCategoryDtos,
  itemEnvelope,
  paginatedEnvelope,
  resourceEnvelope,
  savedRecipeDto,
} from '../../test/queryFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { renderPage } from '../../test/pageTestUtils'
import type { SavedRecipeDto } from '../../types/apiUserRecipes'
import { SavedRecipesScreen } from './SavedRecipesScreen'

const chickenCurry: SavedRecipeDto = {
  ...savedRecipeDto,
  id: 21,
  name: 'Chicken Curry',
  category: canonicalCategoryDtos[1],
  total_minutes: null,
}

interface ServeOptions {
  pages?: SavedRecipeDto[][]
  failDelete?: boolean
  failList?: number
}

function serve({ failDelete = false, failList = 0, pages = [[savedRecipeDto, chickenCurry]] }: ServeOptions = {}) {
  const calls: InternalAxiosRequestConfig[] = []
  let listFailures = failList
  setApiAdapter(async (config) => {
    calls.push(config)
    if (config.url === '/categories') {
      return makeAxiosResponse(config, resourceEnvelope(canonicalCategoryDtos))
    }
    if (config.url === '/saved-recipes' && config.method === 'get') {
      if (listFailures-- > 0) {
        throw makeAxiosError(config, 500, 'internal_error', 'Saved list offline.')
      }
      const page = Number(config.params?.page ?? 1)
      return makeAxiosResponse(
        config,
        paginatedEnvelope(pages[page - 1] ?? [], {
          currentPage: page,
          lastPage: pages.length,
        }),
      )
    }
    if (config.method === 'delete') {
      if (failDelete) {
        throw makeAxiosError(config, 500, 'internal_error', 'Delete failed.')
      }
      return makeAxiosResponse(config, itemEnvelope(null))
    }
    throw makeAxiosError(config, 404, 'not_found', 'Not found.')
  })
  return calls
}

function renderScreen() {
  return renderPage(<SavedRecipesScreen />, { path: '/saved' })
}

describe('SavedRecipesScreen', () => {
  it('lists the customer saved recipes from the API', async () => {
    serve()
    renderScreen()

    const list = await screen.findByRole('list', { name: 'Saved recipes' })
    expect(within(list).getByText('Sri Lankan Parippu Curry')).toBeInTheDocument()
    expect(within(list).getByText('Chicken Curry')).toBeInTheDocument()
    expect(within(list).getByText('Time not provided')).toBeInTheDocument()
    expect(within(list).getByText('35 min')).toBeInTheDocument()
  })

  it('filters by canonical category', async () => {
    serve()
    const user = userEvent.setup()
    renderScreen()

    await screen.findByRole('list', { name: 'Saved recipes' })
    const group = screen.getByRole('group', { name: 'Filter saved recipes by category' })
    await user.click(within(group).getByRole('button', { name: 'Chicken' }))
    expect(screen.queryByText('Sri Lankan Parippu Curry')).not.toBeInTheDocument()
    expect(screen.getByText('Chicken Curry')).toBeInTheDocument()

    await user.click(within(group).getByRole('button', { name: 'Pumpkin' }))
    expect(screen.getByText('No saved recipes in this category')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show all saved' }))
    expect(screen.getByText('Sri Lankan Parippu Curry')).toBeInTheDocument()
  })

  it('removes a recipe by recipe ID and updates the list immediately', async () => {
    const calls = serve()
    const user = userEvent.setup()
    renderScreen()

    await user.click(
      await screen.findByRole('button', { name: 'Remove Chicken Curry from saved recipes' }),
    )
    await waitFor(() =>
      expect(calls.some((call) => call.method === 'delete')).toBe(true),
    )
    expect(calls.find((call) => call.method === 'delete')?.url).toBe('/saved-recipes/21')
    expect(await screen.findByText('Chicken Curry removed from saved recipes.')).toBeInTheDocument()
  })

  it('restores a recipe when removal fails', async () => {
    serve({ failDelete: true })
    const user = userEvent.setup()
    renderScreen()

    await user.click(
      await screen.findByRole('button', { name: 'Remove Chicken Curry from saved recipes' }),
    )
    expect(
      await screen.findByText('Could not remove Chicken Curry. Delete failed.'),
    ).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Saved recipes' })
    expect(within(list).getByText('Chicken Curry')).toBeInTheDocument()
  })

  it('shows an empty state with a link to browse', async () => {
    serve({ pages: [[]] })
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('No saved recipes yet')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Browse recipes' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/search')
  })

  it('loads more pages on request', async () => {
    serve({ pages: [[savedRecipeDto], [chickenCurry]] })
    const user = userEvent.setup()
    renderScreen()

    await screen.findByText('Sri Lankan Parippu Curry')
    await user.click(await screen.findByRole('button', { name: 'Load more' }))
    expect(await screen.findByText('Chicken Curry')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument(),
    )
  })

  it('shows an error and retries', async () => {
    serve({ failList: 2 })
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('Saved recipes could not load')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Chicken Curry')).toBeInTheDocument()
  })

  it('opens a saved recipe', async () => {
    serve()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByText('Chicken Curry'))
    expect(screen.getByTestId('location')).toHaveTextContent('/recipes/21')
  })
})
