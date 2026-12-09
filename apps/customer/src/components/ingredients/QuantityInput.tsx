import { useId } from 'react'
import { MEASUREMENT_UNITS } from '../../types/ingredients'
import { cn } from '../../utils/cn'

export interface QuantityInputProps {
  label: string
  value: string
  unit: string
  error?: string
  onValueChange: (value: string) => void
  onUnitChange: (unit: string) => void
}

export function QuantityInput({
  error,
  label,
  onUnitChange,
  onValueChange,
  unit,
  value,
}: QuantityInputProps) {
  const generatedId = useId()
  const inputId = `${generatedId}-quantity`
  const errorId = `${generatedId}-error`
  const unitListId = `${generatedId}-units`

  return (
    <div className="grid min-w-0 gap-1">
      <label className="sr-only" htmlFor={inputId}>
        {label}
      </label>
      <div className="grid min-w-0 grid-cols-2 gap-1">
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          aria-label={`Quantity for ${label}`}
          className={cn(
            'h-[42px] min-w-0 rounded-control border border-light-border bg-white px-3 text-base text-dark-text focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/15',
            error &&
              'border-chilli-red focus:border-chilli-red focus:ring-chilli-red/15',
          )}
          id={inputId}
          inputMode="decimal"
          onChange={(event) => onValueChange(event.target.value)}
          type="text"
          value={value}
        />
        <input
          aria-label={`Unit for ${label}`}
          className="h-[42px] min-w-0 rounded-control border border-light-border bg-white px-2 text-sm text-dark-text focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/15"
          list={unitListId}
          onChange={(event) => onUnitChange(event.target.value)}
          type="text"
          value={unit}
        />
        <datalist id={unitListId}>
          {MEASUREMENT_UNITS.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      </div>
      {error && (
        <p
          className="text-[11px] font-medium text-chilli-red"
          id={errorId}
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  )
}
