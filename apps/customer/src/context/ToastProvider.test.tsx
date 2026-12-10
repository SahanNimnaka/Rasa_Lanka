import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TOAST_DURATION_MS, ToastProvider } from './ToastProvider'
import { useToast } from './toastStore'

function Trigger({ message, tone }: { message: string; tone?: 'success' | 'error' | 'info' }) {
  const { notify } = useToast()
  return (
    <button onClick={() => notify(message, tone)} type="button">
      Notify {message}
    </button>
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('ToastProvider', () => {
  it('announces messages in a live region and dismisses them', async () => {
    const user = userEvent.setup()
    render(
      <ToastProvider>
        <Trigger message="Recipe saved." tone="success" />
      </ToastProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Notify Recipe saved.' }))
    const region = screen.getByRole('status')
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(region).toHaveTextContent('Recipe saved.')

    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(screen.queryByText('Recipe saved.')).not.toBeInTheDocument()
  })

  it('removes messages automatically', () => {
    vi.useFakeTimers()
    render(
      <ToastProvider>
        <Trigger message="Done." />
      </ToastProvider>,
    )

    act(() => {
      screen.getByRole('button', { name: 'Notify Done.' }).click()
    })
    expect(screen.getByText('Done.')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS)
    })
    expect(screen.queryByText('Done.')).not.toBeInTheDocument()
  })

  it('keeps at most three messages', () => {
    render(
      <ToastProvider>
        {['One', 'Two', 'Three', 'Four'].map((message) => (
          <Trigger key={message} message={message} />
        ))}
      </ToastProvider>,
    )

    act(() => {
      for (const message of ['One', 'Two', 'Three', 'Four']) {
        screen.getByRole('button', { name: `Notify ${message}` }).click()
      }
    })

    const region = screen.getByRole('status')
    expect(region).not.toHaveTextContent('One')
    expect(region).toHaveTextContent('Four')
  })

  it('is a safe no-op outside the provider', async () => {
    const user = userEvent.setup()
    render(<Trigger message="Ignored." />)

    await user.click(screen.getByRole('button', { name: 'Notify Ignored.' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
