import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AuthContext } from './authStore'
import { CookingFlowProvider } from './CookingFlowContext'
import { COOKING_FLOW_STORAGE_KEY, useCookingFlow } from './cookingFlowStore'
import { createAuthValue } from '../test/authTestUtils'
import { testUser } from '../test/authFixtures'

const CHECKLIST_KEY = 'rasalanka.cooking-checklist.7'

function Probe() {
  const flow = useCookingFlow()
  return <output data-testid="servings">{flow.servings}</output>
}

function seedSession() {
  window.sessionStorage.setItem(
    COOKING_FLOW_STORAGE_KEY,
    JSON.stringify({ ingredients: [], servings: 5, stepIndex: 0 }),
  )
  window.sessionStorage.setItem(CHECKLIST_KEY, JSON.stringify(['1']))
  window.sessionStorage.setItem('unrelated.key', 'kept')
}

function tree(auth: ReturnType<typeof createAuthValue>) {
  return (
    <AuthContext value={auth}>
      <CookingFlowProvider>
        <Probe />
      </CookingFlowProvider>
    </AuthContext>
  )
}

afterEach(() => window.sessionStorage.clear())

describe('CookingFlowProvider and sign-out', () => {
  it('clears the cooking session when the customer signs out', () => {
    seedSession()
    const { rerender } = render(tree(createAuthValue()))
    expect(screen.getByTestId('servings')).toHaveTextContent('5')

    rerender(
      tree(createAuthValue({ user: null, status: 'unauthenticated', isAuthenticated: false })),
    )

    expect(screen.getByTestId('servings')).toHaveTextContent('2')
    expect(window.sessionStorage.getItem(CHECKLIST_KEY)).toBeNull()
    expect(window.sessionStorage.getItem('unrelated.key')).toBe('kept')
    expect(
      JSON.parse(window.sessionStorage.getItem(COOKING_FLOW_STORAGE_KEY) ?? '{}').servings,
    ).toBe(2)
  })

  it('keeps progress when the session merely expired', () => {
    seedSession()
    const { rerender } = render(tree(createAuthValue()))

    rerender(
      tree(
        createAuthValue({
          user: null,
          status: 'unauthenticated',
          isAuthenticated: false,
          sessionExpired: true,
        }),
      ),
    )

    expect(screen.getByTestId('servings')).toHaveTextContent('5')
    expect(window.sessionStorage.getItem(CHECKLIST_KEY)).not.toBeNull()
  })

  it('clears the cooking session when a different customer signs in', () => {
    seedSession()
    const { rerender } = render(tree(createAuthValue()))
    rerender(tree(createAuthValue({ user: { ...testUser, id: testUser.id + 1 } })))

    expect(screen.getByTestId('servings')).toHaveTextContent('2')
    expect(window.sessionStorage.getItem(CHECKLIST_KEY)).toBeNull()
  })
})
