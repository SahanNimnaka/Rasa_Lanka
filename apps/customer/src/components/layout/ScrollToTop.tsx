import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/**
 * Starts each newly opened screen at the top. Back and forward are left alone
 * so the browser can return people to where they were in a list.
 */
export function ScrollToTop() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (navigationType !== 'POP') {
      document.scrollingElement?.scrollTo?.(0, 0)
    }
  }, [navigationType, pathname])

  return null
}
