import { Flame } from 'lucide-react'
import type { NutritionDto } from '../../types/apiNutrition'

function amount(value: number, unit: string): string {
  // Small values keep one decimal; a precise-looking "564.9 kcal" would overstate an estimate.
  const digits = unit !== 'kcal' && value < 10 ? 1 : 0
  const rounded = value.toLocaleString('en', { maximumFractionDigits: digits })
  return rounded === '0' && value > 0 ? `<0.1 ${unit}` : `${rounded} ${unit}`
}

/** Energy and nutrients of a recipe (per serving) or an ingredient (per 100 g). */
export function NutritionPanel({ nutrition }: { nutrition: NutritionDto }) {
  const isRecipe = nutrition.basis === 'per_serving'
  const main: Array<[string, number | null, string]> = [
    ['Energy', nutrition.energy_kcal, 'kcal'],
    ['Protein', nutrition.protein_g, 'g'],
    ['Carbs', nutrition.carbohydrate_g, 'g'],
    ['Fat', nutrition.fat_g, 'g'],
  ]
  const more: Array<[string, number | null, string]> = [
    ['Saturated fat', nutrition.saturated_fat_g, 'g'],
    ['Fibre', nutrition.fibre_g, 'g'],
    ['Sodium', nutrition.sodium_mg, 'mg'],
    ['Potassium', nutrition.potassium_mg, 'mg'],
    ['Calcium', nutrition.calcium_mg, 'mg'],
    ['Iron', nutrition.iron_mg, 'mg'],
    ['Vitamin C', nutrition.vitamin_c_mg, 'mg'],
    ['Vitamin A', nutrition.vitamin_a_ug, 'µg'],
  ]
  const moreKnown = more.filter(([, value]) => value !== null)

  return (
    <section
      aria-label="Nutrition"
      className="mt-5 rounded-card border border-light-border bg-white p-4 shadow-card"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="flex items-center gap-1.5 font-display text-base font-semibold">
          <Flame
            aria-hidden="true"
            className="self-center text-spice-orange"
            size={16}
          />
          Nutrition
        </h3>
        <span className="text-xs font-semibold text-muted">
          {isRecipe ? 'Per serving' : 'Per 100 g'}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
        {main.map(([label, value, unit]) => (
          <div
            className="flex flex-col-reverse rounded-xl bg-sage/60 px-1 py-2.5"
            key={label}
          >
            <dt className="text-[11px] text-muted">{label}</dt>
            <dd className="text-sm font-semibold text-ink">
              {value === null ? '—' : amount(value, unit)}
            </dd>
          </div>
        ))}
      </dl>

      {moreKnown.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer py-1 text-xs font-semibold text-terracotta">
            More nutrients
          </summary>
          <dl className="mt-1 divide-y divide-light-border">
            {moreKnown.map(([label, value, unit]) => (
              <div className="flex justify-between py-1.5" key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold text-ink">
                  {label === 'Sodium' &&
                    nutrition.salt_not_counted &&
                    'at least '}
                  {amount(value!, unit)}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      <p className="mt-2 text-[11px] leading-4 text-muted">
        {nutrition.food_name && `Values are for: ${nutrition.food_name}. `}
        {nutrition.confidence === 'low' &&
          'Rough estimate: some amounts in this recipe had to be assumed. '}
        {nutrition.salt_not_counted && 'Salt added to taste is not counted. '}
        {isRecipe &&
          'Estimated from the ingredients, not reviewed by a nutritionist. '}
        {nutrition.source && `Source: ${nutrition.source}.`}
      </p>
    </section>
  )
}
