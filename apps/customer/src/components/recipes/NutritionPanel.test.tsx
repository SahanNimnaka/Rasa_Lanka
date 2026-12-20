import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ingredientNutritionDto, recipeNutritionDto } from '../../test/queryFixtures'
import { NutritionPanel } from './NutritionPanel'

describe('NutritionPanel', () => {
  it('shows recipe values per serving as an estimate', () => {
    render(<NutritionPanel nutrition={recipeNutritionDto} />)
    expect(screen.getByText('Per serving')).toBeInTheDocument()
    expect(screen.getByText('565 kcal')).toBeInTheDocument()
    expect(screen.getByText('7.3 g')).toBeInTheDocument()
    expect(screen.getByText('at least 18 mg')).toBeInTheDocument()
    expect(screen.getByText(/Rough estimate/)).toHaveTextContent('not reviewed by a nutritionist')
  })

  it('shows ingredient values per 100 g and says which food they are for', () => {
    render(<NutritionPanel nutrition={ingredientNutritionDto} />)
    expect(screen.getByText('Per 100 g')).toBeInTheDocument()
    expect(screen.getByText(/Values are for: Red lentils \(dhal\), dry/)).toBeInTheDocument()
    expect(screen.queryByText(/Rough estimate/)).not.toBeInTheDocument()
  })

  it('leaves out unknown nutrients and does not round a trace to zero', () => {
    render(<NutritionPanel nutrition={{ ...ingredientNutritionDto, protein_g: null, iron_mg: null, saturated_fat_g: 0.04 }} />)
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.queryByText('Iron')).not.toBeInTheDocument()
    expect(screen.getByText('<0.1 g')).toBeInTheDocument()
  })
})
