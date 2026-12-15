import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { guestAuth, renderPage } from '../../test/pageTestUtils'
import { ForgotPasswordScreen } from './ForgotPasswordScreen'
import { ResetPasswordScreen } from './ResetPasswordScreen'

function messageEnvelope(message: string) {
  return { success: true, data: { message }, meta: { api_version: 'v1' } }
}

function captureApi(
  respond: (config: InternalAxiosRequestConfig) => unknown = () =>
    messageEnvelope('OK'),
) {
  const calls: InternalAxiosRequestConfig[] = []
  setApiAdapter(async (config) => {
    calls.push(config)
    const body = respond(config)
    if (body instanceof Error) {
      throw body
    }
    return makeAxiosResponse(config, body)
  })
  return calls
}

function bodyOf(call: InternalAxiosRequestConfig | undefined): unknown {
  return call ? JSON.parse(String(call.data)) : undefined
}

describe('ForgotPasswordScreen', () => {
  function renderScreen() {
    return renderPage(<ForgotPasswordScreen />, {
      path: '/forgot-password',
      auth: guestAuth,
    })
  }

  it('validates the email before calling the API', async () => {
    const calls = captureApi()
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(await screen.findByText('Email is required')).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })
  it('requests a reset link without revealing whether the account exists', async () => {
    const calls = captureApi()
    const user = userEvent.setup()
    renderScreen()

    await user.type(screen.getByLabelText('Email'), ' sahan@example.com ')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(
      await screen.findByText(/If an account exists for that email address, a password reset link is on its way\./),
    ).toBeInTheDocument()
    expect(bodyOf(calls.find((call) => call.url === '/auth/password/reset-request'))).toEqual({
      email: 'sahan@example.com',
    })
  })

  it('explains rate limiting', async () => {
    captureApi((config) =>
      makeAxiosError(config, 429, 'too_many_requests', 'Too Many Attempts.'),
    )
    const user = userEvent.setup()
    renderScreen()

    await user.type(screen.getByLabelText('Email'), 'sahan@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many requests. Please wait a minute and try again.',
    )
  })
})

describe('ResetPasswordScreen', () => {
  const link = '/reset-password?token=reset-token-123&email=sahan%40example.com'

  function renderScreen(entry = link) {
    return renderPage(<ResetPasswordScreen />, {
      path: '/reset-password',
      initialEntries: [entry],
      auth: guestAuth,
    })
  }

  async function fillPasswords(user: ReturnType<typeof userEvent.setup>, confirm = 'newpass123') {
    await user.type(screen.getByLabelText('New Password'), 'newpass123')
    await user.type(screen.getByLabelText('Confirm New Password'), confirm)
  }

  it('asks for a complete link when the token is missing', async () => {
    const user = userEvent.setup()
    renderScreen('/reset-password')

    expect(
      screen.getByRole('heading', { name: 'Reset link incomplete' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Request a new link' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/forgot-password')
  })

  it('prefills the email and validates matching passwords', async () => {
    const calls = captureApi()
    const user = userEvent.setup()
    renderScreen()

    expect(screen.getByLabelText('Email')).toHaveValue('sahan@example.com')
    await fillPasswords(user, 'different123')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(await screen.findByText('Passwords must match')).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })

  it('resets the password with the token and returns to login', async () => {
    const calls = captureApi()
    const user = userEvent.setup()
    renderScreen()

    // The token is read once and removed from the address bar.
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/reset-password$/),
    )

    await fillPasswords(user)
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/login'),
    )
    expect(bodyOf(calls.find((call) => call.url === '/auth/password/reset'))).toEqual({
      email: 'sahan@example.com',
      token: 'reset-token-123',
      password: 'newpass123',
      password_confirmation: 'newpass123',
    })
  })

  it('explains an invalid or expired token', async () => {
    captureApi((config) =>
      makeAxiosError(config, 401, 'unauthenticated', 'Invalid token.'),
    )
    const user = userEvent.setup()
    renderScreen()

    await fillPasswords(user)
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This reset link is invalid or has expired.',
    )
  })
})
