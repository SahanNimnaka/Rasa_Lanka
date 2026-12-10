import { useCallback, useEffect, useState } from 'react'

function readSet(key: string): Set<string> {
  try {
    const raw = window.sessionStorage.getItem(key)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return new Set(
      Array.isArray(parsed)
        ? parsed.filter((value): value is string => typeof value === 'string')
        : [],
    )
  } catch {
    return new Set()
  }
}

/**
 * A set of IDs persisted in sessionStorage under `key`, e.g. the ingredients
 * ticked off in cooking mode. Survives refresh; cleared with the tab.
 */
export function useSessionIdSet(key: string) {
  const [state, setState] = useState(() => ({ key, ids: readSet(key) }))
  const ids = state.key === key ? state.ids : readSet(key)

  useEffect(() => {
    try {
      window.sessionStorage.setItem(key, JSON.stringify([...ids]))
    } catch {
      // Storage may be unavailable (private mode); in-memory state still works.
    }
  }, [ids, key])

  const toggle = useCallback(
    (id: string) => {
      setState((current) => {
        const base = current.key === key ? current.ids : readSet(key)
        const next = new Set(base)
        if (next.has(id)) {
          next.delete(id)
        } else {
          next.add(id)
        }
        return { key, ids: next }
      })
    },
    [key],
  )

  const clear = useCallback(() => setState({ key, ids: new Set() }), [key])

  return { ids: ids as ReadonlySet<string>, toggle, clear }
}
