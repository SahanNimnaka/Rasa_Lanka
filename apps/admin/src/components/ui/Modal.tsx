import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Card } from './Card'

export interface ModalProps {
  isOpen: boolean
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}

export function Modal({ isOpen, title, onClose, children, wide }: ModalProps) {
  if (!isOpen) return null

  return (
    <div
      aria-labelledby="modal-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
    >
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <Card
        className={`relative max-h-[90vh] w-full overflow-y-auto ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-foreground" id="modal-title">
            {title}
          </h2>
          <button
            aria-label="Close"
            className="rounded-control p-1 text-muted hover:bg-accent hover:text-foreground"
            onClick={onClose}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </Card>
    </div>
  )
}
