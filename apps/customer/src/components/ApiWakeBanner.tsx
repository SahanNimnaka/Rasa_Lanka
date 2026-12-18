import { useState, useSyncExternalStore } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  getApiWakeState,
  retryApiRequest,
  subscribeApiWake,
  type ApiRetryOutcome,
  type ApiWakeState,
} from '../services/apiWake'

export interface ApiWakeBannerProps {
  /** Overrides the configured origin; mainly for tests. */
  wakeUrl?: string | null
}

/**
 * Option B: a sleeping SnapDeploy container cannot be woken by the Vercel
 * rewrite, so the person opens the container's own page in a new tab and then
 * retries. Nothing here opens a tab or sends a request on its own.
 */
export function ApiWakeBanner({ wakeUrl }: ApiWakeBannerProps) {
  const state = useSyncExternalStore(
    subscribeApiWake,
    getApiWakeState,
    getApiWakeState,
  )

  if (!state.sleeping) return null

  // Keyed by sleep episode: a later incident starts with a fresh message and
  // an enabled Open button rather than the previous attempt's state.
  return (
    <ApiWakePanel
      key={state.incident}
      state={state}
      wakeUrl={wakeUrl ?? state.wakeUrl}
    />
  )
}

function ApiWakePanel({
  state,
  wakeUrl,
}: {
  state: ApiWakeState
  wakeUrl: string | null
}) {
  const [retrying, setRetrying] = useState(false)
  const [opened, setOpened] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const url = wakeUrl?.replace(/\/+$/, '') ?? ''

  const handleOpen = () => {
    if (!url) return
    window.open(url, '_blank', 'noopener,noreferrer')
    setOpened(true)
    setMessage(
      'The wake-up page is opening in a new tab. Wait until it loads, then come back to this tab and choose Retry.',
    )
  }

  const handleRetry = async () => {
    if (retrying) return
    setRetrying(true)
    setMessage(null)
    try {
      const outcome: ApiRetryOutcome = await retryApiRequest()
      if (outcome === 'awake') {
        // The failed queries still hold their error state; refetch them now
        // that the container is answering.
        void queryClient.invalidateQueries()
      }
      if (outcome === 'still-sleeping') {
        setMessage(
          'The API is still starting. Wait a little longer, then choose Retry again.',
        )
      } else if (outcome === 'nothing-to-retry') {
        setMessage(
          'There is no failed request to retry. Use the page you were on to try again.',
        )
      } else if (outcome === 'busy') {
        setMessage('A retry is already running.')
      }
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div
      aria-live="assertive"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4"
      role="alert"
    >
      <div className="pointer-events-auto w-full max-w-md rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 shadow-lg">
        <p className="font-semibold">The RasaLanka API is waking up</p>
        <p className="mt-1 leading-5">
          The free demo server sleeps when it is idle. Open its wake-up page in
          a new tab, wait about 60&ndash;90 seconds, then come back and choose
          Retry. Your request is sent again only when you choose Retry.
        </p>
        {message ? (
          <p className="mt-2 leading-5" role="status">
            {message}
          </p>
        ) : null}
        {!url ? (
          <p className="mt-2 leading-5">
            This build has no wake-up page address configured
            (VITE_API_WAKE_URL).
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {url ? (
            <button
              className="rounded-full bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              onClick={handleOpen}
              type="button"
            >
              Open wake-up page
            </button>
          ) : null}
          <button
            className="rounded-full border border-amber-400 bg-white px-4 py-2 font-semibold text-amber-950 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={retrying || !state.canRetry}
            onClick={handleRetry}
            type="button"
          >
            {retrying ? 'Retrying\u2026' : opened ? 'Retry after waking' : 'Retry'}
          </button>
        </div>
      </div>
    </div>
  )
}
