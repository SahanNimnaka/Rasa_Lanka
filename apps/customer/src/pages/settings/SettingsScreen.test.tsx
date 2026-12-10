import { beforeEach, describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InternalAxiosRequestConfig } from 'axios'
import { AppStateProvider } from '../../context/AppStateContext'
import { APP_STATE_STORAGE_KEY } from '../../services/appStateService'
import { itemEnvelope } from '../../test/queryFixtures'
import {
  makeAxiosError,
  makeAxiosResponse,
  setApiAdapter,
} from '../../test/queryTestUtils'
import { renderPage } from '../../test/pageTestUtils'
import { SettingsScreen } from './SettingsScreen'

function renderScreen() {
  return renderPage(
    <AppStateProvider>
      <SettingsScreen />
    </AppStateProvider>,
    { path: '/settings' },
  )
}

describe('SettingsScreen', () => {
  beforeEach(() => {
    delete document.documentElement.dataset.theme
    document.documentElement.classList.remove('theme-dark')
  })

  it('shows honest settings and the application version', () => {
    renderScreen()

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    const notifications = screen.getByRole('switch', { name: 'Notifications' })
    expect(notifications).not.toBeChecked()
    expect(notifications).toBeDisabled()
    expect(notifications).toHaveAccessibleDescription('Not available yet')
    expect(screen.getByRole('switch', { name: 'Dark Mode' })).not.toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Language' })).toHaveValue('English')
    expect(screen.getByRole('option', { name: 'Sinhala (not available yet)' })).toBeDisabled()
    expect(screen.getByRole('option', { name: 'Tamil (not available yet)' })).toBeDisabled()
    expect(screen.getByText(/Settings are saved on this device/)).toBeInTheDocument()
    expect(screen.getByText('Version 1.0.0')).toBeInTheDocument()
  })

  it('changes the real theme and persists it', async () => {
    const user = userEvent.setup()
    const { unmount } = renderScreen()

    expect(document.documentElement.dataset.theme).toBe('light')
    await user.click(screen.getByRole('switch', { name: 'Dark Mode' }))

    expect(screen.getByRole('switch', { name: 'Dark Mode' })).toBeChecked()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement).toHaveClass('theme-dark')
    const stored = JSON.parse(localStorage.getItem(APP_STATE_STORAGE_KEY) ?? '{}')
    expect(stored.settings.darkMode).toBe(true)

    unmount()
    renderScreen()
    expect(screen.getByRole('switch', { name: 'Dark Mode' })).toBeChecked()
  })

  it('clears the server-side history after confirmation', async () => {
    const calls: InternalAxiosRequestConfig[] = []
    setApiAdapter(async (config) => {
      calls.push(config)
      return makeAxiosResponse(config, itemEnvelope(null))
    })
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Clear History' }))
    expect(
      screen.getByRole('alertdialog', { name: 'Clear all history?' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear history' }))

    await waitFor(() =>
      expect(
        calls.some((call) => call.method === 'delete' && call.url === '/recipe-history'),
      ).toBe(true),
    )
    expect(
      await screen.findByText('Your recipe history has been cleared.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('reports a failed clear and keeps the confirmation open', async () => {
    setApiAdapter(async (config) => {
      throw makeAxiosError(config, 500, 'internal_error', 'Clear failed.')
    })
    const user = userEvent.setup()
    renderScreen()

    await user.click(screen.getByRole('button', { name: 'Clear History' }))
    await user.click(screen.getByRole('button', { name: 'Clear history' }))

    expect(
      await screen.findAllByText('Could not clear history. Clear failed.'),
    ).not.toHaveLength(0)
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })
})
