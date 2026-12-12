import { Minus, Plus } from 'lucide-react'
import { Button } from '../ui/Button'
import {
  AGE_GROUPS,
  adultPortions,
  clampHousehold,
  householdSize,
  formatPortions,
  MAX_SERVINGS,
  type AgeGroupKey,
  type Household,
} from '../../services/servingService'
import { cn } from '../../utils/cn'

export interface HouseholdPickerProps {
  value: Household
  onChange: (household: Household) => void
  className?: string
}

/** One stepper per age group, with the resulting number of adult portions. */
export function HouseholdPicker({ className, onChange, value }: HouseholdPickerProps) {
  const total = householdSize(value)
  const portions = adultPortions(value)

  function change(key: AgeGroupKey, delta: number) {
    onChange(clampHousehold({ ...value, [key]: value[key] + delta }))
  }

  return (
    <div className={cn('text-left', className)}>
      <ul className="divide-y divide-light-border overflow-hidden rounded-card border border-light-border bg-white">
        {AGE_GROUPS.map((group) => {
          const count = value[group.key]
          const labelId = `household-${group.key}`
          return (
            <li className="flex items-center gap-3 px-4 py-3" key={group.key}>
              <div className="min-w-0 flex-1" id={labelId}>
                <p className="text-sm font-semibold text-ink">{group.label}</p>
                <p className="text-xs text-secondary-text">{group.ages}</p>
              </div>
              <Button
                aria-label={`Fewer ${group.label.toLowerCase()}`}
                className="h-9 w-9 rounded-full border border-light-border bg-white p-0 shadow-none"
                disabled={count === 0 || total <= 1}
                onClick={() => change(group.key, -1)}
                size="sm"
                variant="ghost"
              >
                <Minus aria-hidden="true" size={16} />
              </Button>
              <output
                aria-labelledby={labelId}
                aria-live="polite"
                className="w-7 text-center font-display text-xl"
                data-testid={`household-count-${group.key}`}
              >
                {count}
              </output>
              <Button
                aria-label={`More ${group.label.toLowerCase()}`}
                className="h-9 w-9 rounded-full border border-light-border bg-white p-0 shadow-none"
                disabled={total >= MAX_SERVINGS}
                onClick={() => change(group.key, 1)}
                size="sm"
                variant="ghost"
              >
                <Plus aria-hidden="true" size={16} />
              </Button>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-center text-sm text-ink" data-testid="household-summary">
        <span className="font-semibold">
          {total} {total === 1 ? 'person' : 'people'}
        </span>
        {' · '}about {formatPortions(portions)} adult {portions === 1 ? 'portion' : 'portions'}
      </p>
      <p className="mt-1 text-center text-[11px] leading-4 text-secondary-text">
        Children and older adults usually eat less. Portion sizes by age are estimates
        from average energy needs and have not been reviewed by a nutritionist.
      </p>
    </div>
  )
}
