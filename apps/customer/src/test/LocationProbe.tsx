import { useLocation } from 'react-router-dom'

/** Renders the current path and query so tests can assert navigation. */
export function LocationProbe() {
  const location = useLocation()
  return (
    <output data-testid="location">
      {location.pathname}
      {location.search}
    </output>
  )
}
