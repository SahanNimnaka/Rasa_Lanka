import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthContext, type AuthContextType } from '../context/authContext'
import { nutritionService } from '../services/management'
import type { NutritionSubject } from '../types/management'
import { NutritionPage } from './NutritionPage'

const brinjal: NutritionSubject = {
  id: 1,
  name: 'Brinjal',
  description: 'A purple vegetable.',
  basis: 'per_100g',
  nutrition: {
    energy_kcal: 30.76, protein_g: 1.48, fat_g: 0.32, saturated_fat_g: 0.07, carbohydrate_g: 3.52, fibre_g: 3.98,
    sodium_mg: 3.55, potassium_mg: 247, calcium_mg: 16.59, iron_mg: 0.37, vitamin_c_mg: 2.09, vitamin_a_ug: 12.17,
    food_name: 'Brinjal, raw', source: 'IFCT 2017 (D031)', confidence: null, salt_not_counted: false, notes: null, updated_at: null,
  },
}
const pandan: NutritionSubject = { id: 2, name: 'Pandan', description: null, basis: 'per_100g', nutrition: null }

function renderPage(permissions = ['ingredients.view', 'ingredients.update', 'recipes.view']) {
  const value: AuthContextType = {
    user: { id: 9, name: 'Admin', email: 'admin@example.test', role: 'content_admin', permissions } as AuthContextType['user'],
    isAuthenticated: true,
    isLoading: false,
    completeLogin: vi.fn(),
    logout: vi.fn(),
    fetchUser: vi.fn(),
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthContext value={value}>
        <NutritionPage />
      </AuthContext>
    </QueryClientProvider>,
  )
}

describe('NutritionPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(nutritionService, 'list').mockResolvedValue({
      data: [brinjal, pandan],
      pagination: { current_page: 1, per_page: 20, total: 2, last_page: 1, from: 1, to: 2 },
    })
  })

  it('adds a description and nutrition to an ingredient that has none', async () => {
    const save = vi.spyOn(nutritionService, 'save').mockResolvedValue(pandan)
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Add nutrition for Pandan' }))
    await user.type(screen.getByLabelText('Short description'), 'A fragrant leaf.')
    await user.type(screen.getByLabelText('Energy (kcal) *'), '41.5')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Pandan: nutrition added.')).toBeInTheDocument()
    expect(save).toHaveBeenCalledWith(
      'ingredients',
      2,
      expect.objectContaining({ description: 'A fragrant leaf.', energy_kcal: 41.5, protein_g: null }),
    )
  })

  it('edits existing values and deletes them after confirmation', async () => {
    const save = vi.spyOn(nutritionService, 'save').mockResolvedValue(brinjal)
    const remove = vi.spyOn(nutritionService, 'remove').mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Edit nutrition for Brinjal' }))
    const protein = screen.getByLabelText('Protein (g)')
    expect(protein).toHaveValue(1.48)
    await user.clear(protein)
    await user.type(protein, '2')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Brinjal: nutrition updated.')).toBeInTheDocument()
    expect(save).toHaveBeenCalledWith('ingredients', 1, expect.objectContaining({ protein_g: 2, fibre_g: 3.98 }))

    await user.click(screen.getByRole('button', { name: 'Delete nutrition for Brinjal' }))
    expect(remove).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Brinjal: nutrition deleted.')).toBeInTheDocument()
    expect(remove).toHaveBeenCalledWith('ingredients', 1)
  })

  it('switches to recipes, where an admin without recipes.update can only look', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Recipes (per serving)' }))
    expect(await screen.findByText('Confidence')).toBeInTheDocument()
    expect(nutritionService.list).toHaveBeenLastCalledWith('recipes', expect.anything())
    expect(screen.queryByRole('button', { name: /Edit nutrition/ })).not.toBeInTheDocument()
  })
})
