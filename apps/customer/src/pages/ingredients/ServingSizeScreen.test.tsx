import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { CookingFlowProvider } from '../../context/CookingFlowContext'
import { ServingSizeScreen } from './ServingSizeScreen'

function ReceivedServings() {
  const location = useLocation()
  const state = location.state as { servings?: number } | null

  return <div data-testid="received-servings">{state?.servings}</div>
}

function renderScreen() {
  render(
    <MemoryRouter initialEntries={['/ingredients/serving-size']}>
      <CookingFlowProvider>
        <Routes>
          <Route
            element={<ServingSizeScreen />}
            path="/ingredients/serving-size"
          />
          <Route
            element={<ReceivedServings />}
            path="/recipes/recommendations"
          />
        </Routes>
      </CookingFlowProvider>
    </MemoryRouter>,
  )
}

describe('ServingSizeScreen', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('defaults to two adults and steps each age group with a lower bound', async () => {
    const user = userEvent.setup()
    renderScreen()

    expect(
      screen.getByRole('heading', { name: 'Serving Size' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('household-count-adults')).toHaveTextContent('2')
    expect(screen.getByTestId('household-summary')).toHaveTextContent(
      '2 people · about 2 adult portions',
    )

    await user.click(screen.getByRole('button', { name: 'Fewer adults & teens' }))
    expect(screen.getByTestId('household-count-adults')).toHaveTextContent('1')
    // At least one person is always being cooked for.
    expect(
      screen.getByRole('button', { name: 'Fewer adults & teens' }),
    ).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Fewer kids' })).toBeDisabled()
  })

  it('counts children and older adults as smaller portions and passes the head count on', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'More kids' }))
    await user.click(screen.getByRole('button', { name: 'More small kids' }))
    await user.click(screen.getByRole('button', { name: 'More elderly' }))

    // 2 x 1.00 + 0.77 + 0.46 + 0.80 = 4.03 adult portions
    expect(screen.getByTestId('household-summary')).toHaveTextContent(
      '5 people · about 4 adult portions',
    )
    expect(screen.getByText(/not been reviewed by a nutritionist/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Find Recipes' }))
    expect(screen.getByTestId('received-servings')).toHaveTextContent('5')
  })
})
