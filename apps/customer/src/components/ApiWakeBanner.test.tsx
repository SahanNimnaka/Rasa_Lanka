import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiWakeBanner } from './ApiWakeBanner'
import {
  getApiWakeState,
  reportApiSleeping,
  resetApiWakeForTests,
} from '../services/apiWake'

const WAKE_URL = 'https://rasalanka-api.containers.snapdeploy.app'

function renderBanner(wakeUrl: string | null = WAKE_URL) {
  const client = new QueryClient()
  const result = render(
    <QueryClientProvider client={client}>
      <ApiWakeBanner wakeUrl={wakeUrl} />
    </QueryClientProvider>,
  )
  return { ...result, client }
}

beforeEach(() => {
  resetApiWakeForTests()
})

describe('ApiWakeBanner', () => {
  it('renders nothing while the API is awake', () => {
    const { container } = renderBanner()
    expect(container).toBeEmptyDOMElement()
  })

  it('explains the wake-up and never opens a tab by itself', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    act(() => reportApiSleeping(vi.fn()))

    renderBanner()

    expect(screen.getByText('The RasaLanka API is waking up')).toBeInTheDocument()
    expect(screen.getByText(/60–90 seconds/)).toBeInTheDocument()
    expect(open).not.toHaveBeenCalled()
  })

  it('opens the configured SnapDeploy page in a new tab when asked', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    act(() => reportApiSleeping(vi.fn()))

    renderBanner(`${WAKE_URL}/`)
    fireEvent.click(screen.getByRole('button', { name: 'Open wake-up page' }))

    expect(open).toHaveBeenCalledTimes(1)
    expect(open).toHaveBeenCalledWith(WAKE_URL, '_blank', 'noopener,noreferrer')
    expect(screen.getByRole('status')).toHaveTextContent('opening in a new tab')
    expect(screen.getByRole('button', { name: 'Retry after waking' })).toBeInTheDocument()
  })

  it('replays the failed request once, refreshes queries and closes when the API answers', async () => {
    act(() => reportApiSleeping(vi.fn().mockResolvedValue('ok')))
    const { container, client } = renderBanner()
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    })

    await waitFor(() => expect(container).toBeEmptyDOMElement())
    expect(getApiWakeState().sleeping).toBe(false)
    expect(invalidate).toHaveBeenCalledTimes(1)
  })

  it('asks the person to wait when the API is still asleep, without looping', async () => {
    const request = vi
      .fn()
      .mockRejectedValue(
        Object.assign(new Error('503'), {
          response: {
            status: 503,
            data: '<html>waking</html>',
            headers: { 'content-type': 'text/html' },
          },
        }),
      )
    act(() => reportApiSleeping(request))
    renderBanner()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    })

    expect(await screen.findByText(/still starting/)).toBeInTheDocument()
    expect(request).toHaveBeenCalledTimes(1)
    expect(getApiWakeState().sleeping).toBe(true)
  })

  it('disables Retry when there is no failed request to replay', () => {
    act(() => reportApiSleeping())
    renderBanner()

    expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled()
  })

  it('explains a missing wake-up address instead of offering a dead button', () => {
    act(() => reportApiSleeping(vi.fn()))
    renderBanner(null)

    expect(screen.getByText(/VITE_API_WAKE_URL/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open wake-up page' })).not.toBeInTheDocument()
  })
})
