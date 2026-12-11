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
import { VerifyEmailLinkScreen } from './VerifyEmailLinkScreen'
import { VerifyEmailNoticeScreen } from './VerifyEmailNoticeScreen'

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

describe('VerifyEmailNoticeScreen', () => {
  function renderScreen(state: Record<string, unknown> = { email: 'sahan@example.com', registered: true }) {
    return renderPage(<VerifyEmailNoticeScreen />, {
      path: '/verify-email',
      initialEntries: [{ pathname: '/verify-email', state }],
      auth: guestAuth,
    })
  }

  it('explains the next step after registration', () => {
    captureApi()
    renderScreen()

    expect(screen.getByRole('heading', { name: 'Verify Your Email' })).toBeInTheDocument()
    expect(screen.getByText(/Your account has been created/)).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('sahan@example.com')
  })

  it('resends the verification email', async () => {
    const calls = captureApi()
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Resend verification email' }))

    expect(
      await screen.findByText(/If that address has an unverified account, a new verification email has been sent\./),
    ).toBeInTheDocument()
    expect(bodyOf(calls.find((call) => call.url === '/auth/verify-email/resend'))).toEqual({
      email: 'sahan@example.com',
    })
  })

  it('never reveals whether an address is already verified', async () => {
    captureApi(() => messageEnvelope('Email already verified.'))
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Resend verification email' }))
    expect(
      await screen.findByText(/If that address has an unverified account, a new verification email has been sent\./),
    ).toBeInTheDocument()
    expect(screen.queryByText(/already verified/)).not.toBeInTheDocument()
  })
})

describe('VerifyEmailLinkScreen', () => {
  const PATH = '/verify-email/:id/:hash'

  function renderScreen(entry: string) {
    return renderPage(<VerifyEmailLinkScreen />, {
      path: PATH,
      initialEntries: [entry],
      auth: guestAuth,
    })
  }

  it('forwards the signed link to the API once and confirms success', async () => {
    const calls = captureApi(() => messageEnvelope('Email verified successfully.'))
    const user = userEvent.setup()
    renderScreen('/verify-email/7/abc123?expires=1700000000&signature=sig')

    expect(await screen.findByRole('heading', { name: 'Email verified' })).toBeInTheDocument()
    const verifyCalls = calls.filter((call) => call.url?.startsWith('/auth/verify-email/'))
    expect(verifyCalls).toHaveLength(1)
    expect(verifyCalls[0].url).toBe('/auth/verify-email/7/abc123')
    expect(verifyCalls[0].params).toEqual({ expires: '1700000000', signature: 'sig' })

    await user.click(screen.getByRole('button', { name: 'Go to login' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('reports an already verified address', async () => {
    captureApi(() => messageEnvelope('Email already verified.'))
    renderScreen('/verify-email/7/abc123?expires=1&signature=sig')

    expect(
      await screen.findByRole('heading', { name: 'Email already verified' }),
    ).toBeInTheDocument()
  })

  it('explains an invalid or expired link', async () => {
    captureApi((config) =>
      makeAxiosError(config, 401, 'unauthenticated', 'Invalid verification link.'),
    )
    renderScreen('/verify-email/7/abc123?expires=1&signature=bad')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This verification link is invalid or has expired.',
    )
  })

  it('does not call the API for an incomplete link', () => {
    const calls = captureApi()
    renderScreen('/verify-email/7/abc123')

    expect(screen.getByRole('alert')).toHaveTextContent('This verification link is incomplete.')
    expect(calls).toHaveLength(0)
  })
})
