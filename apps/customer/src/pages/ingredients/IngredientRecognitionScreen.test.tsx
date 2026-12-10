import { afterEach, describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import { ingredientDto, laravelPage } from '../../test/queryFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { renderPage } from '../../test/pageTestUtils'
import { COOKING_FLOW_STORAGE_KEY } from '../../context/cookingFlowStore'
import {
  RECOGNITION_UNAVAILABLE_NOTICE,
  setRecognitionProvider,
} from '../../services/recognitionService'
import type { IngredientDto } from '../../types/apiIngredients'
import { IngredientRecognitionScreen } from './IngredientRecognitionScreen'

const PATH = '/ingredients/recognition'
const image = {
  dataUrl: 'data:image/png;base64,AAAA',
  name: 'kitchen.png',
  source: 'upload' as const,
}

const coconut: IngredientDto = {
  ...ingredientDto,
  id: 82,
  canonical_name: 'Coconut milk',
  normalized_name: 'coconut milk',
}

function serveCatalogue(
  handler: (config: InternalAxiosRequestConfig) => IngredientDto[] | { lastPage: number; data: IngredientDto[] } = () => [
    ingredientDto,
    coconut,
  ],
) {
  const calls: InternalAxiosRequestConfig[] = []
  setApiAdapter(async (config) => {
    calls.push(config)
    const result = handler(config)
    const data = Array.isArray(result) ? result : result.data
    const lastPage = Array.isArray(result) ? 1 : result.lastPage
    return makeAxiosResponse(
      config,
      laravelPage(data, {
        currentPage: Number(config.params?.page ?? 1),
        lastPage,
        path: 'http://localhost/api/v1/ingredients',
      }),
    )
  })
  return calls
}

function renderScreen(withImage = true) {
  return renderPage(<IngredientRecognitionScreen />, {
    path: PATH,
    initialEntries: [
      withImage ? { pathname: PATH, state: { image } } : PATH,
    ],
  })
}

afterEach(() => {
  setRecognitionProvider(null)
})

describe('IngredientRecognitionScreen', () => {
  it('states clearly that the photo is not analysed', async () => {
    serveCatalogue()
    renderScreen()

    expect(screen.getByRole('img', { name: 'Your ingredient photo' })).toHaveAttribute(
      'src',
      image.dataUrl,
    )
    expect(
      screen.getByText('Photo kept for your reference only — not analysed'),
    ).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(RECOGNITION_UNAVAILABLE_NOTICE)
    expect(screen.queryByText(/% match|confidence/i)).not.toBeInTheDocument()
    expect(await screen.findByLabelText('Select Coconut milk')).toBeInTheDocument()
  })

  it('keeps Continue disabled until an ingredient is selected', async () => {
    serveCatalogue()
    const user = userEvent.setup()
    renderScreen(false)

    const confirm = screen.getByRole('button', { name: 'Confirm & Continue' })
    expect(confirm).toBeDisabled()
    expect(screen.getByText('Select at least one ingredient to continue.')).toBeInTheDocument()

    await user.click(await screen.findByLabelText('Select Red lentils (masoor dhal)'))
    expect(confirm).toBeEnabled()
    expect(screen.getByRole('heading', { name: 'Selected (1)' })).toBeInTheDocument()
  })

  it('stores real catalogue IDs in the cooking flow and continues', async () => {
    serveCatalogue()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByLabelText('Select Coconut milk'))
    await user.click(screen.getByRole('button', { name: 'Confirm & Continue' }))

    expect(screen.getByTestId('location')).toHaveTextContent('/ingredients/quantities')
    const stored = JSON.parse(sessionStorage.getItem(COOKING_FLOW_STORAGE_KEY) ?? '{}')
    expect(stored.ingredients).toEqual([
      expect.objectContaining({ id: '82', name: 'Coconut milk', source: 'catalogue' }),
    ])
  })

  it('removes a selected ingredient from its chip', async () => {
    serveCatalogue()
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByLabelText('Select Coconut milk'))
    const chips = screen.getByRole('list', { name: 'Selected ingredients' })
    await user.click(within(chips).getByRole('button', { name: 'Remove Coconut milk' }))

    expect(screen.getByRole('heading', { name: 'Selected (0)' })).toBeInTheDocument()
    expect(screen.getByLabelText('Select Coconut milk')).not.toBeChecked()
  })

  it('searches the catalogue through the API search parameter', async () => {
    const calls = serveCatalogue((config) =>
      config.params?.search === 'coco' ? [coconut] : [ingredientDto, coconut],
    )
    const user = userEvent.setup()
    renderScreen()

    await user.type(screen.getByLabelText('Search ingredients'), 'coco')

    await waitFor(() =>
      expect(screen.queryByLabelText('Select Red lentils (masoor dhal)')).not.toBeInTheDocument(),
    )
    expect(calls.at(-1)?.params).toMatchObject({ search: 'coco', page: 1, per_page: 10 })
  })

  it('shows an empty state for searches without matches', async () => {
    serveCatalogue((config) => (config.params?.search ? [] : [ingredientDto]))
    const user = userEvent.setup()
    renderScreen()

    await user.type(screen.getByLabelText('Search ingredients'), 'durian')
    expect(await screen.findByText('No ingredients match this search.')).toBeInTheDocument()
  })

  it('paginates the catalogue', async () => {
    const calls = serveCatalogue((config) =>
      Number(config.params?.page ?? 1) === 1
        ? { lastPage: 2, data: [ingredientDto] }
        : { lastPage: 2, data: [coconut] },
    )
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByLabelText('Select Coconut milk')).toBeInTheDocument()
    expect(calls.at(-1)?.params).toMatchObject({ page: 2 })
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  })

  it('shows a catalogue error and recovers on retry', async () => {
    let failures = 1
    setApiAdapter(async (config) => {
      if (failures-- > 0) {
        throw makeAxiosError(config, 500, 'internal_error', 'Catalogue offline.')
      }
      return makeAxiosResponse(config, laravelPage([ingredientDto]))
    })
    const user = userEvent.setup()
    renderScreen()

    expect(await screen.findByText('Ingredient catalogue unavailable.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      await screen.findByLabelText('Select Red lentils (masoor dhal)'),
    ).toBeInTheDocument()
  })

  it('shows suggestions from a registered recognition provider for confirmation', async () => {
    serveCatalogue()
    setRecognitionProvider({
      id: 'test-provider',
      isAvailable: true,
      recognize: async () => ({
        status: 'completed',
        provider: 'test-provider',
        suggestions: [
          { label: 'Red lentils', confidence: 0.9, ingredientId: '81' },
          { label: 'Curry leaves', confidence: null, ingredientId: null },
        ],
      }),
    })
    const user = userEvent.setup()
    renderScreen()

    expect(
      await screen.findByRole('heading', { name: 'Recognition suggestions' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    expect(await screen.findByText('(not in catalogue)')).toBeInTheDocument()

    // Nothing is selected until the customer confirms it.
    expect(screen.getByRole('heading', { name: 'Selected (0)' })).toBeInTheDocument()
    await user.click(screen.getByLabelText('Select Red lentils'))
    expect(screen.getByRole('heading', { name: 'Selected (1)' })).toBeInTheDocument()
  })
})
