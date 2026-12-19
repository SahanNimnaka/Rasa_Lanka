import { cn } from '../../utils/cn'

export interface ToggleSwitchProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  describedBy?: string
}

export function ToggleSwitch({
  checked,
  describedBy,
  disabled = false,
  label,
  onChange,
}: ToggleSwitchProps) {
  return (
    <button
      aria-checked={checked}
      aria-describedby={describedBy}
      aria-label={label}
      className={cn(
        'relative h-8 w-14 shrink-0 rounded-full transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-terracotta' : 'bg-muted/40',
      )}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      role="switch"
      type="button"
    >
      <span
        aria-hidden="true"
        className={cn(
          'toggle-knob absolute top-1 left-0 h-6 w-6 rounded-full bg-white shadow-card transition-transform',
          checked ? 'translate-x-7' : 'translate-x-1',
        )}
      />
    </button>
  )
}
