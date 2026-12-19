import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { ScrollToTop } from './ScrollToTop'

function Links() {
  const navigate = useNavigate()
  return (
    <>
      <button onClick={() => navigate('/recipes/1')}>Open</button>
      <button onClick={() => navigate(-1)}>Back</button>
    </>
  )
}



it('scrolls up for a new screen but not when going back', async () => {
  const scrollTo = vi.fn()
  Object.defineProperty(document, 'scrollingElement', {
    configurable: true,
    value: { scrollTo },
  })
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/search']}>
      <ScrollToTop />
      <Links />
    </MemoryRouter>,
  )
  expect(scrollTo).not.toHaveBeenCalled()

  await user.click(screen.getByText('Open'))
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0)

  await user.click(screen.getByText('Back'))
  expect(scrollTo).toHaveBeenCalledTimes(1)
  Reflect.deleteProperty(document, 'scrollingElement')
})
