import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../utils/cn'

export interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title: string
  /** Visually hide the heading when the content shows its own title art. */
  hideTitle?: boolean
  children: ReactNode
  className?: string
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * A modal sheet: slides up from the bottom on phones and sits centred on
 * wider screens. Escape and the backdrop close it, focus stays inside while
 * open and returns to the opener afterwards, and the page behind does not
 * scroll.
 */
export function BottomSheet({
  children,
  className,
  hideTitle = false,
  onClose,
  open,
  title,
}: BottomSheetProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) {
      return
    }
    const opener = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) {
        return
      }
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (items.length === 0) {
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      opener?.focus?.()
    }
  }, [open])

  if (!open) {
    return null
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        aria-hidden="true"
        className="sheet-backdrop absolute inset-0 bg-[#1d211c]/55 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className={cn(
          'sheet-panel relative max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] bg-warm-cream pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-elevated sm:rounded-[28px]',
          className,
        )}
        ref={panelRef}
        role="dialog"
      >
        <div aria-hidden="true" className="sticky top-0 z-10 flex justify-center pt-2.5 sm:hidden">
          <span className="h-1.5 w-11 rounded-full bg-ink/20" />
        </div>
        <button
          aria-label="Close"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-card backdrop-blur transition-colors hover:bg-white"
          onClick={onClose}
          ref={closeRef}
          type="button"
        >
          <X aria-hidden="true" size={18} />
        </button>
        <h2 className={hideTitle ? 'sr-only' : 'px-5 pt-5 pr-14 font-display text-xl font-semibold'} id={titleId}>
          {title}
        </h2>
        {children}
      </div>
    </div>,
    document.body,
  )
}
