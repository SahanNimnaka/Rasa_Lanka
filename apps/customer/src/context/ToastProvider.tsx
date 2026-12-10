import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { cn } from '../utils/cn'
import {
  ToastContext,
  type ToastContextValue,
  type ToastMessage,
  type ToastTone,
} from './toastStore'

export const TOAST_DURATION_MS = 4000
const MAX_TOASTS = 3

const TONE_STYLES: Record<ToastTone, string> = {
  success: 'border-fresh-green/40 text-forest-green',
  error: 'border-chilli-red/40 text-chilli-red',
  info: 'border-forest-green/20 text-ink',
}

const TONE_ICONS = {
  success: CheckCircle2,
  error: TriangleAlert,
  info: Info,
} as const

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const nextId = useRef(1)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = nextId.current++
      setToasts((current) => [...current, { id, message, tone }].slice(-MAX_TOASTS))
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), TOAST_DURATION_MS),
      )
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      for (const timer of activeTimers.values()) {
        clearTimeout(timer)
      }
      activeTimers.clear()
    }
  }, [])

  const value = useMemo<ToastContextValue>(
    () => ({ notify, dismiss }),
    [dismiss, notify],
  )

  return (
    <ToastContext value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-4 z-50 mx-auto flex w-full max-w-[430px] flex-col gap-2 px-4 md:max-w-md"
        role="status"
      >
        {toasts.map((toast) => {
          const Icon = TONE_ICONS[toast.tone]
          return (
            <div
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-card border bg-white px-4 py-3 text-sm font-semibold shadow-elevated',
                TONE_STYLES[toast.tone],
              )}
              key={toast.id}
            >
              <Icon aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
              <p className="min-w-0 flex-1 leading-5">{toast.message}</p>
              <button
                aria-label="Dismiss notification"
                className="-m-1 shrink-0 rounded-full p-1 text-muted hover:text-ink"
                onClick={() => dismiss(toast.id)}
                type="button"
              >
                <X aria-hidden="true" size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext>
  )
}
