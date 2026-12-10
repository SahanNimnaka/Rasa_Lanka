import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import { ApiError } from '../../services/api'
import { testUser } from '../../test/authFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { renderPage } from '../../test/pageTestUtils'
import { ProfileScreen } from './ProfileScreen'

function renderScreen(auth = {}) {
  return renderPage(<ProfileScreen />, { path: '/profile', auth })
}

describe('ProfileScreen', () => {
  it('shows the account returned by the API', () => {
    renderScreen()

    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument()
    expect(screen.getByText('Sahan Perera')).toBeInTheDocument()
    expect(screen.getByText('sahan@example.com')).toBeInTheDocument()
    expect(screen.getByText('Email verified')).toBeInTheDocument()
    expect(screen.getByText('Member since November 2026')).toBeInTheDocument()
    expect(
      screen.getByText('Editing your name or email is not available in the app yet.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /edit profile/i })).not.toBeInTheDocument()
  })

  it('flags an unverified email address', () => {
    renderScreen({ user: { ...testUser, email_verified_at: null } })

    expect(screen.getByText('Email not verified')).toBeInTheDocument()
  })

  it.each([
    ['Saved Recipes', '/saved'],
    ['History', '/history'],
    ['Cooking Preferences', '/preferences'],
    ['Settings', '/settings'],
    ['About', '/about'],
  ])('opens %s', async (label, path) => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: label }))
    expect(screen.getByTestId('location')).toHaveTextContent(path)
  })

  it('emails a password reset link to the account address', async () => {
    const calls: InternalAxiosRequestConfig[] = []
    setApiAdapter(async (config) => {
      calls.push(config)
      return makeAxiosResponse(config, {
        success: true,
        data: { message: 'Sent.' },
        meta: { api_version: 'v1' },
      })
    })
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Email me a password reset link' }))

    expect(
      await screen.findByText('A password reset link has been sent to sahan@example.com.'),
    ).toBeInTheDocument()
    const request = calls.find((call) => call.url === '/auth/password/reset-request')
    expect(JSON.parse(String(request?.data))).toEqual({ email: 'sahan@example.com' })
  })

  it('explains rate limiting on reset requests', async () => {
    setApiAdapter(async (config) => {
      throw makeAxiosError(config, 429, 'too_many_requests', 'Too Many Attempts.')
    })
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Email me a password reset link' }))
    expect(
      await screen.findByText('Too many requests. Please wait a minute and try again.'),
    ).toBeInTheDocument()
  })

  it('signs out and returns to login', async () => {
    const logout = vi.fn().mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderScreen({ logout })

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(logout).toHaveBeenCalledTimes(1)
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/login'),
    )
  })

  it('keeps the customer signed in when logout fails', async () => {
    const logout = vi.fn().mockRejectedValue(new ApiError('Nope', 500, 'internal_error'))
    const user = userEvent.setup()
    renderScreen({ logout })

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(
      await screen.findByText('Could not sign out. Please try again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled()
    expect(screen.getByTestId('location')).toHaveTextContent('/profile')
  })
})
