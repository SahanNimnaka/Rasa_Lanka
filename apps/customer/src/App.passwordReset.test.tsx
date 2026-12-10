import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from './App'
import { apiMockState, mockApiAdapter } from './test/apiMock'
import { LocationProbe } from './test/LocationProbe'
import { createTestQueryClient, makeAxiosError, makeAxiosResponse, setApiAdapter } from './test/queryTestUtils'

const TOKEN = 'reset-token-abc123'
const VALID_LINK = `/reset-password?token=${TOKEN}&email=sahan%40example.com`

/** Wraps the default mock backend with a controllable reset endpoint. */
function serveReset(outcome: 'success' | 'invalid-token' = 'success') {
  const resetCalls: InternalAxiosRequestConfig[] = []
  setApiAdapter(async (config) => {
    if (config.method === 'post' && config.url === '/auth/password/reset') {
      resetCalls.push(config)
      if (outcome === 'invalid-token') {
        throw makeAxiosError(
          config,
          401,
          'unauthenticated',
          'The provided password reset token is invalid.',
        )
      }
      // The API revokes every session of the account on a successful reset.
      apiMockState.authenticated = false
      return makeAxiosResponse(config, {
        success: true,
        data: { message: 'Password reset successfully.' },
        meta: { api_version: 'v1' },
      })
    }
    return mockApiAdapter(config)
  })
  return resetCalls
}

function renderApp(entry: string, signedIn: boolean) {
  apiMockState.authenticated = signedIn
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AppRoutes queryClient={createTestQueryClient()} />
      <LocationProbe />
    </MemoryRouter>,
  )
}

async function submitNewPassword(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('New Password'), 'newpass123')
  await user.type(screen.getByLabelText('Confirm New Password'), 'newpass123')
  await user.click(screen.getByRole('button', { name: 'Reset password' }))
}

describe('password reset link routing', () => {
  it('lets a signed-out customer open a valid reset link', async () => {
    serveReset()
    renderApp(VALID_LINK, false)

    expect(
      await screen.findByRole('heading', { name: 'Choose a New Password' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('sahan@example.com')
    // The token is used for the request only, never rendered by the app.
    const page = screen.getByRole('main')
    expect(page).not.toHaveTextContent(TOKEN)
    for (const input of page.querySelectorAll('input')) {
      expect(input.value).not.toContain(TOKEN)
    }
  })

  it('lets a signed-in customer open a valid reset link without being redirected', async () => {
    serveReset()
    renderApp(VALID_LINK, true)

    // Wait until the session check has finished so a guard would have run.
    await waitFor(() => expect(apiMockState.authenticated).toBe(true))
    expect(
      await screen.findByRole('heading', { name: 'Choose a New Password' }),
    ).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getByTestId('location')).toHaveTextContent('/reset-password')
    expect(
      screen.queryByRole('heading', { name: /Welcome/ }),
    ).not.toBeInTheDocument()
  })

  it.each([
    ['signed out', false],
    ['signed in', true],
  ])('explains a missing token when %s', async (_label, signedIn) => {
    const calls = serveReset()
    renderApp('/reset-password?email=sahan%40example.com', signedIn)

    expect(
      await screen.findByRole('heading', { name: 'Reset link incomplete' }),
    ).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })

  it('reports an invalid token without signing the customer out', async () => {
    const calls = serveReset('invalid-token')
    const user = userEvent.setup()
    renderApp(VALID_LINK, true)

    await screen.findByRole('heading', { name: 'Choose a New Password' })
    await submitNewPassword(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This reset link is invalid or has expired.',
    )
    expect(calls).toHaveLength(1)
    // A 401 from the reset endpoint is not a session expiry.
    expect(screen.getByTestId('location')).toHaveTextContent('/reset-password')
    expect(
      screen.queryByText('Your session has ended. Please log in again to continue.'),
    ).not.toBeInTheDocument()
  })

  it('resets the password for a signed-out customer and shows the login notice', async () => {
    const calls = serveReset()
    const user = userEvent.setup()
    renderApp(VALID_LINK, false)

    await screen.findByRole('heading', { name: 'Choose a New Password' })
    await submitNewPassword(user)

    expect(
      await screen.findByText('Your password has been reset. Log in with your new password.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument()
    expect(JSON.parse(String(calls[0].data))).toEqual({
      email: 'sahan@example.com',
      token: TOKEN,
      password: 'newpass123',
      password_confirmation: 'newpass123',
    })
  })

  it('resets the password for a signed-in customer, signs them out and shows the login notice', async () => {
    const calls = serveReset()
    const user = userEvent.setup()
    renderApp(VALID_LINK, true)

    await screen.findByRole('heading', { name: 'Choose a New Password' })
    await submitNewPassword(user)

    expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Your password has been reset and you have been signed out. Log in with your new password.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/session has ended/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
    expect(calls).toHaveLength(1)
  })
})

describe('guest-only routes are unchanged', () => {
  it.each(['/login', '/register', '/forgot-password'])(
    'still sends a signed-in customer from %s to home',
    async (path) => {
      renderApp(path, true)

      expect(
        await screen.findByRole('heading', { name: 'Welcome, Sahan' }),
      ).toBeInTheDocument()
      expect(screen.getByTestId('location')).toHaveTextContent('/home')
    },
  )

  it('still shows login to a signed-out customer', async () => {
    renderApp('/login', false)

    expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument()
  })

  it('still protects customer routes from signed-out visitors', async () => {
    renderApp('/profile', false)

    expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })
})
