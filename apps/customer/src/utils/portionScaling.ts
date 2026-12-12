/**
 * Estimated recipe quantities for a household (owner decision P4-01, 2026-12-13).
 *
 * factor = adult portions ÷ recipe yield, where adult portions come from the
 * provisional age factors in `servingService` (energy ratios, not yet approved by
 * a nutritionist, so everything here is presented as an estimate).
 *
 * Which lines are scaled follows section 5 of
 * data/recipes/reports/PORTION_CALCULATION_VALIDATION_REPORT.md:
 * - main ingredients, coconut, oil used in the dish, salt and ground spices: scaled
 *   (spices and chilli are flagged so the screen can suggest less for children);
 * - whole aromatics (curry leaves, pandan, cinnamon, cardamom, cloves, lemongrass…):
 *   kept at the recipe amount, since flavour depends on the pot, not on each eater;
 * - frying oil: kept, as it is the cooking medium and mostly not eaten;
 * - ranges, "to taste", "as needed" and anything without a single number: shown as
 *   written (the source gives no single value to multiply; DATA-10, DATA-11).
 * Units are never converted (DATA-11): 6 tsp stays "6 tsp".
 */
import type { RecipeIngredientViewModel } from '../services/mappers/recipeMappers'
import { adultPortions, type Household } from '../services/servingService'
import { displayValue, originalQuantityLabel } from './cookingRecipe'

export type LineTreatment = 'scaled' | 'aromatic' | 'frying-oil' | 'as-written'

export interface PortionScale {
  /** Multiplier applied to scalable quantities. */
  factor: number
  /** Adult-sized portions the household needs. */
  adultPortions: number
  /** Servings the source recipe makes. */
  baseServings: number
  /** True when the recipe's own serving count is an assumption, not source-stated. */
  yieldEstimated: boolean
}

export interface ScaledQuantity {
  treatment: LineTreatment
  /** Amount to show: the estimate for scaled lines, otherwise the recipe wording. */
  label: string | null
  /** The recipe's own wording, for reference. */
  originalLabel: string | null
  /** Ground spice or chilli: scaled, but children may want less. */
  isSpice: boolean
}

const SCALABLE_YIELD_BASES = new Set(['source_stated', 'assumed'])

/** Null when the recipe has no usable serving count, so nothing can be scaled. */
export function recipePortionScale(
  recipe: { baseServings: string | null; yieldBasis: string | null },
  household: Household,
): PortionScale | null {
  const base = Number(recipe.baseServings)
  if (!Number.isFinite(base) || base <= 0 || !SCALABLE_YIELD_BASES.has(recipe.yieldBasis ?? '')) {
    return null
  }
  const portions = adultPortions(household)
  return {
    factor: portions / base,
    adultPortions: portions,
    baseServings: base,
    yieldEstimated: recipe.yieldBasis === 'assumed',
  }
}

const FRYING_OIL = /\b(for (deep[- ]?)?frying|deep[- ]?fry(ing)?|to fry)\b/i
const AROMATIC_NAME =
  /\b(curry lea(f|ves)|karapincha|pandan|rampe|cinnamon|cardamom|cloves?|lemon ?grass|sera|bay lea(f|ves)|star anise|goraka|kaffir|lime lea(f|ves)|mace|nutmeg)\b/i
const AROMATIC_UNIT = /^(sprigs?|leaf|leaves|small leaf|medium leaf|large leaf|sticks?|quills?|pods?|stalks?|bunch(es)?)$/i
const SPICE =
  /\b(chill?i(es)?|chili|pepper|curry powder|turmeric|cumin|coriander|fennel|mustard|fenugreek|garam masala|paprika|cayenne)\b/i
const NOT_HOT = /\b(bell pepper|capsicum)\b/i

export function classifyLine(line: RecipeIngredientViewModel): LineTreatment {
  const names = `${line.name} ${line.ingredientName ?? ''}`
  const unit = (displayValue(line.originalUnitText) ?? '').trim()
  if (FRYING_OIL.test(names)) {
    return 'frying-oil'
  }
  // Garlic is a main seasoning measured in cloves, not a whole aromatic spice.
  if (!/garlic/i.test(names) && (AROMATIC_NAME.test(names) || AROMATIC_UNIT.test(unit))) {
    return 'aromatic'
  }
  if (line.quantity.kind !== 'exact' || parseQuantity(line.quantity.value) === null) {
    return 'as-written'
  }
  return 'scaled'
}

export function scaleIngredientLine(
  line: RecipeIngredientViewModel,
  scale: PortionScale | null,
): ScaledQuantity {
  const originalLabel = originalQuantityLabel(line)
  const names = `${line.name} ${line.ingredientName ?? ''}`
  const isSpice = SPICE.test(names) && !NOT_HOT.test(names)
  const treatment = classifyLine(line)
  const value = parseQuantity(line.quantity.value)
  if (!scale || treatment !== 'scaled' || value === null) {
    return { treatment, label: originalLabel, originalLabel, isSpice }
  }
  const unit = displayValue(line.originalUnitText)
  const amount = formatAmount(value * scale.factor, unit)
  // Keep the source's size words ("2 medium" → "5 medium"), drop its number.
  const words = (displayValue(line.originalQuantityText) ?? '')
    .replace(/^[\s\d.,/½¼¾⅛⅜⅝⅞⅓⅔–-]+/, '')
    .trim()
  const unitPart = unit && !words.toLowerCase().includes(unit.toLowerCase()) ? unit : null
  const label = [amount, words || null, unitPart].filter(Boolean).join(' ')
  return { treatment, label, originalLabel, isSpice }
}

function parseQuantity(value: string | null): number | null {
  if (value === null) {
    return null
  }
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

const FRACTIONS: Record<number, string> = {
  0.125: '⅛',
  0.25: '¼',
  0.375: '⅜',
  0.5: '½',
  0.625: '⅝',
  0.75: '¾',
  0.875: '⅞',
}

/** Rounds to a sensible step for the unit and never rounds a real amount down to 0. */
export function formatAmount(value: number, unit: string | null): string {
  const u = (unit ?? '').toLowerCase()
  if (/^(g|ml)$/.test(u)) {
    const step = value < 20 ? 1 : value < 100 ? 5 : 10
    return String(Math.max(step, Math.round(value / step) * step))
  }
  if (/^(kg|l)$/.test(u)) {
    return trimDecimal(Math.max(0.05, Math.round(value / 0.05) * 0.05))
  }
  if (/^(tsp|pinch(es)?|drops?)$/.test(u)) {
    return fraction(value, 0.125)
  }
  if (/^(tbsp|cups?|lb|oz)$/.test(u)) {
    return fraction(value, 0.25)
  }
  // Whole items, cloves, pieces, sizes, cans…
  return fraction(value, 0.5)
}

function fraction(value: number, step: number): string {
  const rounded = Math.max(step, Math.round(value / step) * step)
  const whole = Math.floor(rounded + 1e-9)
  const rest = Math.round((rounded - whole) * 1000) / 1000
  const glyph = FRACTIONS[rest]
  if (rest === 0 || !glyph) {
    return String(rest === 0 ? whole : trimDecimal(rounded))
  }
  return whole > 0 ? `${whole} ${glyph}` : glyph
}

function trimDecimal(value: number): string {
  return String(Math.round(value * 100) / 100)
}
