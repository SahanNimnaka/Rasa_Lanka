import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import {
  itemEnvelope,
  paginatedEnvelope,
  recipeHistoryEntryDto,
} from '../../test/queryFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { renderPage } from '../../test/pageTestUtils'
import type { RecipeHistoryEntryDto } from '../../types/apiUserRecipes'
import { HistoryScreen } from './HistoryScreen'

const older: RecipeHistoryEntryDto = {
  ...recipeHistoryEntryDto,
  id: 30,
  name: 'Polos Curry',
  viewed_at: '2026-11-01T08:30:00.000000Z',
}

interface ServeOptions {
  pages?: RecipeHistoryEntryDto[][]
  failList?: number
  failClear?: boolean
}

function serve({ failClear = false, failList = 0, pages = [[recipeHistoryEntryDto, older]] }: ServeOptions = {}) {
  const calls: InternalAxiosRequestConfig[] = []
  let failures = failList
  let cleared = false
  setApiAdapter(async (config) => {
    calls.push(config)
    if (config.url === '/recipe-history' && config.method === 'get') {
      if (failures-- > 0) {
        throw makeAxiosError(config, 500, 'internal_error', 'History offline.')
      }
      const page = Number(config.params?.page ?? 1)
      return makeAxiosResponse(
        config,
        paginatedEnvelope(cleared ? [] : (pages[page - 1] ?? []), {
          currentPage: page,
          lastPage: cleared ? 1 : pages.length,
          path: 'http://localhost/api/v1/recipe-history',
        }),
      )
    }
    if (config.url === '/recipe-history' && config.method === 'delete') {
      if (failClear) {
        throw makeAxiosError(config, 500, 'internal_error', 'Clear failed.')
      }
      cleared = true
      return makeAxiosResponse(config, itemEnvelope(null))
    }
    throw makeAxiosError(config, 404, 'not_found', 'Not found.')
  })
  return calls
}

function renderScreen() {
  return renderPage(<HistoryScreen />, { path: '/history' })
}

describe('HistoryScreen', () => {
  it('lists the server history in API order', async () => {
    serve()
    renderScreen()

    const buttons = await screen.findAllByRole('button', { name: /Curry/ })
    expect(buttons.map((button) => button.textContent)).toEqual([
      expect.stringContaining('Sri Lankan Parippu Curry'),
      expect.stringContaining('Polos Curry'),
    ])
    expect(buttons[0]).toHaveTextContent('Parippu')
  })

  it('confirms before clearing the history through the API', async () => {
    const calls = serve()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Delete History' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Delete all history?' })
    expect(dialog).toHaveAccessibleDescription(/Saved recipes are not affected/)

    await user.click(screen.getByRole('button', { name: 'Clear history' }))
    await waitFor(() =>
      expect(calls.some((call) => call.method === 'delete')).toBe(true),
    )
    expect(await screen.findByText('Your history is empty')).toBeInTheDocument()
    expect(screen.getByText('Your recipe history has been cleared.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete History' })).not.toBeInTheDocument()
  })

  it('can cancel the confirmation', async () => {
    const calls = serve()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Delete History' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(calls.some((call) => call.method === 'delete')).toBe(false)
  })

  it('reports a failed clear and keeps the history', async () => {
    serve({ failClear: true })
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Delete History' }))
    await user.click(screen.getByRole('button', { name: 'Clear history' }))

    expect(
      await screen.findAllByText('Could not clear history. Clear failed.'),
    ).not.toHaveLength(0)
    expect(screen.getByText('Polos Curry')).toBeInTheDocument()
  })

  it('shows an empty state linking to search', async () => {
    serve({ pages: [[]] })
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Find recipes' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/search')
  })

  it('shows an error with a working retry', async () => {
    serve({ failList: 1 })
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('History could not load')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Polos Curry')).toBeInTheDocument()
  })

  it('loads more pages on request', async () => {
    serve({ pages: [[recipeHistoryEntryDto], [older]] })
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Load more' }))
    expect(await screen.findByText('Polos Curry')).toBeInTheDocument()
  })

  it('opens a recipe from the history', async () => {
    serve()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByText('Polos Curry'))
    expect(screen.getByTestId('location')).toHaveTextContent('/recipes/30')
  })
})
