export const DEFAULT_SERVINGS = 2
export const MIN_SERVINGS = 1
export const MAX_SERVINGS = 20

export function clampServings(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_SERVINGS
  }

  return Math.max(MIN_SERVINGS, Math.min(MAX_SERVINGS, Math.floor(value)))
}

/**
 * Who the meal is for, by age group. Owner decision 2026-12-13 (DECISION_REGISTER
 * P4-01): quantities are scaled by "adult portions" using the provisional
 * energy-ratio factors from PORTION_CALCULATION_VALIDATION_REPORT.md and shown
 * to customers as estimates, because no nutritionist has approved them yet.
 */
export interface Household {
  smallKids: number
  kids: number
  adults: number
  elderly: number
}

export type AgeGroupKey = keyof Household

export interface AgeGroup {
  key: AgeGroupKey
  label: string
  ages: string
  /** Energy need relative to an adult (FAO/WHO/UNU 2004; ICMR-NIN 2020). Provisional. */
  factor: number
}

export const AGE_GROUPS: readonly AgeGroup[] = [
  { key: 'adults', label: 'Adults & teens', ages: '13–59 years', factor: 1 },
  { key: 'kids', label: 'Kids', ages: '5–12 years', factor: 0.77 },
  { key: 'smallKids', label: 'Small kids', ages: '1–4 years', factor: 0.46 },
  { key: 'elderly', label: 'Elderly', ages: '60+ years', factor: 0.8 },
]

export function householdFromServings(servings: number): Household {
  return { smallKids: 0, kids: 0, adults: clampServings(servings), elderly: 0 }
}

export function householdSize(household: Household): number {
  return household.smallKids + household.kids + household.adults + household.elderly
}

/** Whole, non-negative counts; at least 1 person and at most MAX_SERVINGS in total. */
export function clampHousehold(household: Partial<Household>): Household {
  const count = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
  const result: Household = {
    smallKids: count(household.smallKids),
    kids: count(household.kids),
    adults: count(household.adults),
    elderly: count(household.elderly),
  }
  // Trim from the largest groups first if the total is over the limit.
  while (householdSize(result) > MAX_SERVINGS) {
    const largest = (Object.keys(result) as AgeGroupKey[]).reduce((a, b) =>
      result[b] > result[a] ? b : a,
    )
    result[largest] -= 1
  }
  if (householdSize(result) < MIN_SERVINGS) {
    result.adults = MIN_SERVINGS
  }
  return result
}

/** Sum of each person's age factor: how many adult-sized portions to cook. */
export function adultPortions(household: Household): number {
  const total = AGE_GROUPS.reduce((sum, group) => sum + household[group.key] * group.factor, 0)
  return Math.round(total * 100) / 100
}

/** "2 adults, 1 kid" — groups in AGE_GROUPS order, empty groups left out. */
export function describeHousehold(household: Household): string {
  const names: Record<AgeGroupKey, [string, string]> = {
    adults: ['adult', 'adults'],
    kids: ['kid', 'kids'],
    smallKids: ['small kid', 'small kids'],
    elderly: ['elderly person', 'elderly people'],
  }
  const parts = AGE_GROUPS.filter((group) => household[group.key] > 0).map((group) => {
    const n = household[group.key]
    return `${n} ${names[group.key][n === 1 ? 0 : 1]}`
  })
  return parts.length > 0 ? parts.join(', ') : '1 adult'
}

export function isSameHousehold(a: Household, b: Household): boolean {
  return AGE_GROUPS.every((group) => a[group.key] === b[group.key])
}

/** Adult portions for display: whole numbers as-is, otherwise one decimal. */
export function formatPortions(portions: number): string {
  const rounded = Math.round(portions * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}
