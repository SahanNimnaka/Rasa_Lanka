import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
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
import { renderPage } from '../../test/pageTestUtils'
import type { RecipeSummaryDto } from '../../types/apiRecipes'
import { useNavigate } from 'react-router-dom'
import { SEARCH_PAGE_SIZE, SearchScreen } from './SearchScreen'

const quick: RecipeSummaryDto = {
  ...recipeSummaryDto,
  id: 12,
  name: 'Potato Tempered',
  category: canonicalCategoryDtos[4],
  total_minutes: 12,
}

type RecipesHandler = (
  config: InternalAxiosRequestConfig,
) => { data: RecipeSummaryDto[]; lastPage?: number; total?: number }

function serve(handler: RecipesHandler = () => ({ data: [recipeSummaryDto, quick] })) {
  const recipeCalls: InternalAxiosRequestConfig[] = []
  setApiAdapter(async (config) => {
    if (config.url === '/categories') {
      return makeAxiosResponse(config, resourceEnvelope(canonicalCategoryDtos))
    }
    if (config.url === '/recipes') {
      recipeCalls.push(config)
      const result = handler(config)
      return makeAxiosResponse(
        config,
        laravelPage(result.data, {
          currentPage: Number(config.params?.page ?? 1),
          lastPage: result.lastPage ?? 1,
          total: result.total ?? result.data.length,
        }),
      )
    }
    return makeAxiosResponse(config, paginatedEnvelope([]))
  })
  return recipeCalls
}

function renderScreen(entry = '/search') {
  return renderPage(<SearchScreen />, { path: '/search', initialEntries: [entry] })
}

describe('SearchScreen', () => {
  it('lists published recipes from the API with real metadata', async () => {
    const calls = serve()
    renderScreen()

    expect(
      await screen.findByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 recipes found')).toBeInTheDocument()
    expect(calls[0].params).toEqual({ page: 1, per_page: SEARCH_PAGE_SIZE })
    expect(screen.queryByText(/rating|popular/i)).not.toBeInTheDocument()
  })

  it('sends the search text to the API and keeps it in the URL', async () => {
    const calls = serve((config) =>
      config.params?.search === 'parippu'
        ? { data: [recipeSummaryDto] }
        : { data: [recipeSummaryDto, quick] },
    )
    const user = userEvent.setup()
    renderScreen()

    await user.type(
      screen.getByRole('searchbox', { name: 'Search recipes by name' }),
      'parippu{Enter}',
    )

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Potato Tempered' })).not.toBeInTheDocument(),
    )
    expect(calls.at(-1)?.params).toMatchObject({ search: 'parippu', page: 1 })
    expect(screen.getByTestId('location')).toHaveTextContent('/search?q=parippu')
  })

  it('clears the search text with one button', async () => {
    const calls = serve()
    const user = userEvent.setup()
    renderScreen('/search?q=curry')

    await user.click(screen.getByRole('button', { name: 'Clear search' }))

    const input = screen.getByRole('searchbox', { name: 'Search recipes by name' })
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
    expect(screen.getByTestId('location')).toHaveTextContent(/\/search$/)
    await waitFor(() => expect(calls.at(-1)?.params).not.toHaveProperty('search'))
  })

  it('shows the six canonical categories and filters by slug', async () => {
    const calls = serve()
    const user = userEvent.setup()
    renderScreen()

    const group = screen.getByRole('group', { name: 'Recipe category' })
    await within(group).findByRole('button', { name: 'Brinjal' })
    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['All', 'Brinjal', 'Chicken', 'Jackfruit', 'Parippu', 'Potato', 'Pumpkin'])

    await user.click(within(group).getByRole('button', { name: 'Potato' }))
    await waitFor(() => expect(calls.at(-1)?.params).toMatchObject({ category: 'potato' }))
    expect(screen.getByRole('heading', { name: 'Potato recipes' })).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: 'Potato' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('restores filters from the URL', async () => {
    const calls = serve()
    renderScreen('/search?q=curry&category=parippu&page=2')

    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0].params).toEqual({
      page: 2,
      per_page: SEARCH_PAGE_SIZE,
      search: 'curry',
      category: 'parippu',
    })
    expect(screen.getByRole('searchbox')).toHaveValue('curry')
  })

  it('filters the loaded page by total time and says so', async () => {
    serve()
    const user = userEvent.setup()
    renderScreen()

    await screen.findByRole('heading', { name: 'Potato Tempered' })
    await user.click(screen.getByRole('button', { name: 'Under 15 min' }))

    expect(
      screen.queryByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).not.toBeInTheDocument()
    expect(screen.getByText(/1 on this page match the time filter/)).toBeInTheDocument()
    expect(
      screen.getByText(/Time is filtered within the current page of results/),
    ).toBeInTheDocument()
  })

  it('paginates through API pages', async () => {
    const calls = serve(() => ({ data: [recipeSummaryDto], lastPage: 3, total: 30 }))
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(calls.at(-1)?.params).toMatchObject({ page: 2 }))
    expect(await screen.findByText('Page 2 of 3')).toBeInTheDocument()
  })

  it('shows empty states and resets filters', async () => {
    serve((config) => ({ data: config.params?.search ? [] : [recipeSummaryDto] }))
    const user = userEvent.setup()
    renderScreen('/search?q=durian')

    expect(await screen.findByText('No recipes match these filters.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reset filters' }))
    expect(
      await screen.findByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).toBeInTheDocument()
  })

  it('explains when no recipes are published yet', async () => {
    serve(() => ({ data: [] }))
    renderScreen()

    expect(await screen.findByText('No recipes are available yet.')).toBeInTheDocument()
  })

  it('shows a search error and retries', async () => {
    let failures = 1
    setApiAdapter(async (config) => {
      if (config.url === '/recipes') {
        if (failures-- > 0) {
          throw makeAxiosError(config, 500, 'internal_error', 'Search offline.')
        }
        return makeAxiosResponse(config, laravelPage([recipeSummaryDto]))
      }
      return makeAxiosResponse(config, resourceEnvelope(canonicalCategoryDtos))
    })
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('Search offline.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      await screen.findByRole('heading', { name: 'Sri Lankan Parippu Curry' }),
    ).toBeInTheDocument()
  })

  it('opens recipe details', async () => {
    serve()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Potato Tempered' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/recipes/12')
  })

  it('follows the address when the browser goes back', async () => {
    serve()
    const user = userEvent.setup()
    function WithBack() {
      const navigate = useNavigate()
      return (
        <>
          <SearchScreen />
          <button onClick={() => navigate(-1)} type="button">Browser back</button>
        </>
      )
    }
    renderPage(<WithBack />, {
      path: '/search',
      initialEntries: ['/search?q=dhal', '/search?q=potato'],
    })

    const input = screen.getByRole('searchbox', { name: 'Search recipes by name' })
    expect(input).toHaveValue('potato')

    await user.click(screen.getByRole('button', { name: 'Browser back' }))

    expect(input).toHaveValue('dhal')
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(screen.getByTestId('location')).toHaveTextContent('/search?q=dhal')
  })
})
