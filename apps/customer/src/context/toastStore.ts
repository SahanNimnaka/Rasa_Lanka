import { createContext, use } from 'react'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastMessage {
  id: number
  message: string
  tone: ToastTone
}

export interface ToastContextValue {
  notify: (message: string, tone?: ToastTone) => void
  dismiss: (id: number) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

const NOOP_TOASTS: ToastContextValue = {
  notify: () => undefined,
  dismiss: () => undefined,
}

/**
 * Returns the toast API. Outside a provider (isolated component tests) it
 * degrades to a no-op so components never crash for lack of feedback UI.
 */
export function useToast(): ToastContextValue {
  return use(ToastContext) ?? NOOP_TOASTS
}
