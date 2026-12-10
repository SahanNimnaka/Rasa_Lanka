import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { loadAppState, saveAppState } from '../services/appStateService'
import {
  AppStateContext,
  type AppStateActions,
  type AppStateContextValue,
} from './appStateStore'

export interface AppStateProviderProps {
  children: ReactNode
}

export function AppStateProvider({ children }: AppStateProviderProps) {
  const [state, setState] = useState(loadAppState)

  useEffect(() => {
    saveAppState(state)
  }, [state])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = state.settings.darkMode ? 'dark' : 'light'
    root.classList.toggle('theme-dark', state.settings.darkMode)

    return () => {
      delete root.dataset.theme
      root.classList.remove('theme-dark')
    }
  }, [state.settings.darkMode])

  const updatePreferences: AppStateActions['updatePreferences'] = useCallback(
    (preferences) => {
      setState((current) => ({ ...current, preferences: { ...preferences } }))
    },
    [],
  )

  const updateSettings: AppStateActions['updateSettings'] = useCallback(
    (update) => {
      setState((current) => ({
        ...current,
        settings: { ...current.settings, ...update },
      }))
    },
    [],
  )

  const value = useMemo<AppStateContextValue>(
    () => ({ ...state, updatePreferences, updateSettings }),
    [state, updatePreferences, updateSettings],
  )

  return <AppStateContext value={value}>{children}</AppStateContext>
}
