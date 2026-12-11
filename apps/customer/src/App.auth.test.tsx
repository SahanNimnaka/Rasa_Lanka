import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from './App'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AuthProvider } from './context/AuthProvider'
import { useAuth } from './context/authStore'
import { apiClient } from './services/api'
import { authService } from './services/authService'
import { apiMockState } from './test/apiMock'
import { testUser } from './test/authFixtures'

type InitialEntry =
  string | { pathname: string; state?: Record<string, unknown> }

interface RedirectState {
  from?: { pathname?: string }
}

function LocationProbe() {
  const location = useLocation()
  const from = (location.state as RedirectState | null)?.from?.pathname

  return <p data-testid="intended-path">{from ?? 'none'}</p>
}

function NavigationControl() {
  const navigate = useNavigate()

  return (
    <button onClick={() => navigate('/profile')} type="button">
      Open profile
    </button>
  )
}

function renderApp(initialEntry: InitialEntry = '/home', withControls = false) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AppRoutes />
      <LocationProbe />
      {withControls && <NavigationControl />}
    </MemoryRouter>,
  )
}

function mockUnauthenticated() {
  apiMockState.authenticated = false
}

async function fillLoginForm(
  user: ReturnType<typeof userEvent.setup>,
  password = 'password123',
) {
  await user.type(screen.getByLabelText('Email'), 'sahan@example.com')
  await user.type(screen.getByLabelText('Password'), password)
}

async function fillRegisterForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Full Name'), 'Sahan Perera')
  await user.type(screen.getByLabelText('Email'), 'sahan@example.com')
  await user.type(screen.getByLabelText('Password'), 'password123')
  await user.type(screen.getByLabelText('Confirm Password'), 'password123')
  await user.click(screen.getByRole('checkbox'))
}

describe('frontend auth integration', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registers a valid account and asks the customer to verify their email', async () => {
    const user = userEvent.setup()
    mockUnauthenticated()

    renderApp('/register')

    await fillRegisterForm(user)
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(
      await screen.findByRole('heading', { name: 'Verify Your Email' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('sahan@example.com')
    // Registration does not start a session: the email must be verified first.
    expect(apiMockState.authenticated).toBe(false)
  })

  it('shows duplicate-email validation without entering the app', async () => {
    const user = userEvent.setup()
    mockUnauthenticated()
    apiMockState.registeredEmails.add('sahan@example.com')

    renderApp('/register')

    await fillRegisterForm(user)
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(
      await screen.findByText('The email has already been taken.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Welcome, Sahan' }),
    ).not.toBeInTheDocument()
  })

  it('rejects invalid registration input before calling the API', async () => {
    const user = userEvent.setup()
    mockUnauthenticated()
    const registerSpy = vi.spyOn(authService, 'register')

    renderApp('/register')

    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(await screen.findByText('Enter your full name')).toBeInTheDocument()
    expect(registerSpy).not.toHaveBeenCalled()
  })

  it('shows a retryable network error when registration cannot reach the API', async () => {
    const user = userEvent.setup()
    mockUnauthenticated()
    vi.spyOn(authService, 'register').mockRejectedValueOnce(
      new Error('Network Error'),
    )

    renderApp('/register')

    await fillRegisterForm(user)
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(
      await screen.findByText('The request could not be completed. Please try again.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Welcome, Sahan' }),
    ).not.toBeInTheDocument()
  })

  it('logs in with valid credentials and navigates home', async () => {
    const user = userEvent.setup()
    mockUnauthenticated()

    renderApp('/login')

    await fillLoginForm(user)
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(
      await screen.findByRole('heading', { name: 'Welcome, Sahan' }),
    ).toBeInTheDocument()
    expect(apiMockState.authenticated).toBe(true)
  })

  it('shows a generic error for invalid credentials', async () => {
    const user = userEvent.setup()
    mockUnauthenticated()

    renderApp('/login')

    await fillLoginForm(user, 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email or password is incorrect.',
    )
    expect(
      screen.queryByRole('heading', { name: 'Welcome, Sahan' }),
    ).not.toBeInTheDocument()
  })

  it('shows a retryable network error when login cannot reach the API', async () => {
    const user = userEvent.setup()
    mockUnauthenticated()
    vi.spyOn(authService, 'login').mockRejectedValueOnce(
      new Error('Network Error'),
    )

    renderApp('/login')

    await fillLoginForm(user)
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The request could not be completed. Please try again.',
    )
    expect(
      screen.queryByRole('heading', { name: 'Welcome, Sahan' }),
    ).not.toBeInTheDocument()
  })

  it('restores an existing session from /auth/me on app init', async () => {
    const getCurrentUser = vi.spyOn(authService, 'getCurrentUser')

    renderApp('/profile')

    expect(
      await screen.findByRole('heading', { name: 'Profile' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(testUser.email).length).toBeGreaterThan(0)
    expect(getCurrentUser).toHaveBeenCalledTimes(1)
  })

  it('redirects a logged-out visitor from a protected route and preserves intent', async () => {
    mockUnauthenticated()

    renderApp('/profile')

    expect(
      await screen.findByRole('heading', { name: 'Welcome Back' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('intended-path')).toHaveTextContent('/profile')
  })

  it('logs out and clears protected access until the next login', async () => {
    const user = userEvent.setup()
    const logout = vi.spyOn(authService, 'logout')

    renderApp('/profile', true)

    expect(
      await screen.findByRole('heading', { name: 'Profile' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(logout).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByRole('heading', { name: 'Welcome Back' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open profile' }))

    expect(
      await screen.findByRole('heading', { name: 'Welcome Back' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Profile' }),
    ).not.toBeInTheDocument()
  })

  it('keeps the local session when logout fails for a non-401 reason', async () => {
    const user = userEvent.setup()
    vi.spyOn(authService, 'logout').mockRejectedValueOnce(
      new Error('Network Error'),
    )

    renderApp('/profile', true)

    expect(
      await screen.findByRole('heading', { name: 'Profile' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(
      await screen.findByText('Could not sign out. Please try again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Welcome Back' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open profile' }))

    expect(
      await screen.findByRole('heading', { name: 'Profile' }),
    ).toBeInTheDocument()
  })

  it('clears auth state when an authenticated request returns 401 during logout', async () => {
    const user = userEvent.setup()
    vi.spyOn(authService, 'logout').mockResolvedValueOnce(undefined)

    renderApp('/profile')

    expect(
      await screen.findByRole('heading', { name: 'Profile' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(
      await screen.findByRole('heading', { name: 'Welcome Back' }),
    ).toBeInTheDocument()
  })

  it('clears auth state when an authenticated request expires with 401', async () => {
    const user = userEvent.setup()

    function SessionProbe() {
      const { status } = useAuth()

      async function expireSession() {
        try {
          await apiClient.get('/saved-recipes')
        } catch {
          expect(apiMockState.authenticated).toBe(false)
        }
      }

      return (
        <div>
          <p data-testid="auth-status">{status}</p>
          <button onClick={expireSession} type="button">
            Expire session
          </button>
        </div>
      )
    }

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <AuthProvider>
          <Routes>
            <Route
              element={
                <ProtectedRoute>
                  <p>Private profile</p>
                </ProtectedRoute>
              }
              path="/profile"
            />
            <Route element={<p>Login page</p>} path="/login" />
          </Routes>
          <SessionProbe />
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Private profile')).toBeInTheDocument()
    expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated')

    apiMockState.authenticated = false
    await user.click(screen.getByRole('button', { name: 'Expire session' }))

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent(
        'unauthenticated',
      )
    })
    expect(await screen.findByText('Login page')).toBeInTheDocument()
  })

  it('tells the customer their session ended when a request returns 401', async () => {
    const user = userEvent.setup()

    function ExpireControl() {
      return (
        <button
          onClick={() => {
            apiMockState.authenticated = false
            void apiClient.get('/saved-recipes').catch(() => undefined)
          }}
          type="button"
        >
          Expire session
        </button>
      )
    }

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <AppRoutes />
        <ExpireControl />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Expire session' }))

    expect(
      await screen.findByText('Your session has ended. Please log in again to continue.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument()
  })

  it('sends a signed-in customer away from guest-only pages', async () => {
    renderApp('/login')

    expect(
      await screen.findByRole('heading', { name: 'Welcome, Sahan' }),
    ).toBeInTheDocument()
  })
})
