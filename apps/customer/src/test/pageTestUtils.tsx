import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext, type AuthContextValue } from '../context/authStore'
import { CookingFlowProvider } from '../context/CookingFlowContext'
import {
  COOKING_FLOW_STORAGE_KEY,
  type CookingFlowState,
} from '../context/cookingFlowStore'
import { ToastProvider } from '../context/ToastProvider'
import type { IngredientWithQuantity } from '../types/ingredients'
import { createAuthValue } from './authTestUtils'
import { LocationProbe } from './LocationProbe'
import { createTestQueryClient } from './queryTestUtils'

export interface RenderPageOptions {
  /** Route pattern the page is mounted at, e.g. `/recipes/:recipeId`. */
  path: string
  initialEntries?: Array<string | { pathname: string; state?: unknown }>
  auth?: Partial<AuthContextValue>
  queryClient?: QueryClient
}

/**
 * Renders a page inside every provider the customer app uses, with a
 * catch-all route so navigation can be asserted via `LocationProbe`.
 */
export function renderPage(element: ReactElement, options: RenderPageOptions) {
  const queryClient = options.queryClient ?? createTestQueryClient()
  const auth = createAuthValue(options.auth)

  const result = render(
    <QueryClientProvider client={queryClient}>
      <AuthContext value={auth}>
        <ToastProvider>
          <MemoryRouter initialEntries={options.initialEntries ?? [options.path]}>
            <CookingFlowProvider>
              <Routes>
                <Route element={element} path={options.path} />
                <Route element={<p>Other page</p>} path="*" />
              </Routes>
              <LocationProbe />
            </CookingFlowProvider>
          </MemoryRouter>
        </ToastProvider>
      </AuthContext>
    </QueryClientProvider>,
  )

  return { ...result, queryClient, auth }
}

export const guestAuth: Partial<AuthContextValue> = {
  user: null,
  status: 'unauthenticated',
  isAuthenticated: false,
}

export function selectedIngredient(
  overrides: Partial<IngredientWithQuantity> = {},
): IngredientWithQuantity {
  return {
    id: '81',
    name: 'Red lentils (masoor dhal)',
    source: 'catalogue',
    quantity: '250',
    unit: 'g',
    ...overrides,
  }
}

export function seedCookingFlow(state: Partial<CookingFlowState>): void {
  sessionStorage.setItem(
    COOKING_FLOW_STORAGE_KEY,
    JSON.stringify({ ingredients: [], servings: 2, stepIndex: 0, ...state }),
  )
}
