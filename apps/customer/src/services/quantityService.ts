import {
  MEASUREMENT_UNITS,
  type IngredientWithQuantity,
  type MeasurementUnit,
  type SelectedIngredient,
} from '../types/ingredients'

/**
 * Neutral starting value for the customer's own quantity entry. No
 * ingredient-specific amounts are assumed: the customer enters what they have.
 */
const NEUTRAL_DEFAULT_QUANTITY = { quantity: '1', unit: 'piece' } as const

export function isMeasurementUnit(value: unknown): value is MeasurementUnit {
  return MEASUREMENT_UNITS.includes(value as MeasurementUnit)
}

export function normalizeUnit(value: unknown): string {
  if (typeof value !== 'string') {
    return 'piece'
  }

  const trimmed = value.trim()
  return trimmed || 'piece'
}

export function getDefaultQuantity(): {
  quantity: string
  unit: string
} {
  return { ...NEUTRAL_DEFAULT_QUANTITY }
}

export function withDefaultQuantity(
  ingredient: SelectedIngredient | IngredientWithQuantity,
): IngredientWithQuantity {
  if ('quantity' in ingredient && 'unit' in ingredient) {
    return {
      ...ingredient,
      quantity: String(ingredient.quantity),
      unit: normalizeUnit(ingredient.unit),
    }
  }

  return {
    ...ingredient,
    ...getDefaultQuantity(),
  }
}

export function validateQuantity(value: string): string | undefined {
  const trimmed = value.trim()

  if (!trimmed) {
    return 'Enter a quantity'
  }
  if (trimmed.startsWith('-')) {
    return 'Quantity cannot be negative'
  }
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return 'Enter a valid number'
  }
  if (Number(trimmed) <= 0) {
    return 'Quantity must be greater than zero'
  }

  return undefined
}

export function formatQuantity(quantity: string, unit: string): string {
  return `${quantity} ${unit}`.trim()
}
