import type { ReactNode } from 'react'
import { Image as ImageIcon, Trash } from 'lucide-react'
import type { SelectedIngredient } from '../../types/ingredients'
import { Button } from '../ui/Button'

export interface IngredientRowProps {
  ingredient: SelectedIngredient
  selected: boolean
  onToggle: (id: string, selected: boolean) => void
  onRemove?: (id: string) => void
  confidenceLabel?: string
  sourceLabel?: string
  footer?: ReactNode
  action?: ReactNode
}

export function IngredientRow({
  action,
  confidenceLabel = 'Confidence',
  footer,
  ingredient,
  onRemove,
  onToggle,
  selected,
  sourceLabel,
}: IngredientRowProps) {
  const defaultSourceLabel =
    ingredient.source === 'demo'
      ? 'Demo detection — not a catalogue item'
      : ingredient.source === 'catalogue'
        ? 'Laravel catalogue ingredient'
        : 'Manually added (legacy)'
  const isDemoConfidence =
    ingredient.source === 'demo' && ingredient.confidence !== undefined
  const confidenceText = `${confidenceLabel}: ${ingredient.confidence ?? 0}%`
  const detail = isDemoConfidence
    ? confidenceText
    : (sourceLabel ?? defaultSourceLabel)

  return (
    <div className="flex h-[70px] items-center gap-[14px] rounded-card border border-light-border bg-white px-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sage text-forest-green">
        <ImageIcon aria-hidden="true" size={20} strokeWidth={1.7} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-sm font-semibold text-dark-text">
          {ingredient.name}
        </span>
        <span className="block truncate text-[11px] text-secondary-text">
          {isDemoConfidence ? (
            <>
              <span className="sr-only">Demo {confidenceText}</span>
              <span aria-hidden="true" className="capitalize">
                {confidenceText}
              </span>
            </>
          ) : (
            detail
          )}
        </span>
        {footer && (
          <span className="block truncate text-[10px] text-secondary-text">
            {footer}
          </span>
        )}
      </span>

      {action}

      <input
        aria-label={`Select ${ingredient.name}`}
        checked={selected}
        className="h-5 w-5 shrink-0 accent-terracotta"
        onChange={(event) => onToggle(ingredient.id, event.target.checked)}
        type="checkbox"
      />

      {onRemove && (
        <Button
          aria-label={`Remove ${ingredient.name}`}
          className="h-7 w-7 shrink-0 rounded-full p-0 text-chilli-red"
          onClick={() => onRemove(ingredient.id)}
          size="sm"
          variant="ghost"
        >
          <Trash aria-hidden="true" size={15} />
        </Button>
      )}
    </div>
  )
}
