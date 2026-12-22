import { useState } from 'react'
import { Info } from 'lucide-react'
import { BottomSheet } from '../ui/BottomSheet'
import { Button } from '../ui/Button'
import { HouseholdPicker } from './HouseholdPicker'
import { describeHousehold, formatPortions, type Household } from '../../services/servingService'
import type { PortionScale } from '../../utils/portionScaling'

export interface PortionEstimateNoteProps {
  household: Household
  scale: PortionScale | null
  /** The recipe's own yield wording, e.g. "4 servings". */
  yieldLabel: string | null
  onChangeHousehold: (household: Household) => void
}

/**
 * Explains how ingredient amounts were estimated for the household, and lets
 * the cook change who they are cooking for without leaving the recipe.
 * Age-based portions follow DECISION_REGISTER P4-01.
 */
export function PortionEstimateNote({
  household,
  onChangeHousehold,
  scale,
  yieldLabel,
}: PortionEstimateNoteProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(household)
  const hasChildren = household.smallKids + household.kids > 0
  const who = describeHousehold(household)

  function openSheet() {
    setDraft(household)
    setOpen(true)
  }

  function apply() {
    onChangeHousehold(draft)
    setOpen(false)
  }

  return (
    <div
      className="mt-4 rounded-card border border-forest-green/15 bg-sage/50 p-3 text-xs leading-5 text-ink"
      data-testid="portion-estimate-note"
      role="note"
    >
      <div className="flex gap-2">
        <Info aria-hidden="true" className="mt-0.5 shrink-0 text-forest-green" size={14} />
        <div className="min-w-0 flex-1 space-y-1">
          {scale ? (
            <>
              <p className="font-semibold">
                Amounts estimated for {who}, about {formatPortions(scale.adultPortions)} adult{' '}
                {scale.adultPortions === 1 ? 'portion' : 'portions'}. Original recipe:{' '}
                {yieldLabel ?? `${scale.baseServings} servings`}.
              </p>
              {scale.yieldEstimated && (
                <p>This recipe&apos;s serving count is an estimate, so scaled amounts are rougher.</p>
              )}
              {hasChildren && (
                <p>Cooking for children? Consider using less chilli and pepper.</p>
              )}
              <details className="group">
                <summary className="cursor-pointer list-none font-semibold text-forest-green underline decoration-forest-green/30 underline-offset-2 [&::-webkit-details-marker]:hidden">
                  How amounts are worked out
                </summary>
                <div className="mt-1 space-y-1">
                  <p>
                    Amounts marked ≈ are scaled estimates; the recipe&apos;s own amount is
                    shown below each one. Whole spices, leaves and oil for frying stay at the
                    recipe amount, and &ldquo;to taste&rdquo; or range amounts are shown as
                    written.
                  </p>
                  <p className="text-secondary-text">
                    Age-based portions come from average energy needs and have not been
                    reviewed by a nutritionist.
                  </p>
                </div>
              </details>
            </>
          ) : (
            <p>
              You are cooking for {who}. This recipe does not say how many it serves, so
              amounts are shown as written in the original recipe.
            </p>
          )}
        </div>
      </div>
      <Button className="mt-2 h-9 w-full" onClick={openSheet} variant="secondary">
        Change who you&apos;re cooking for
      </Button>

      <BottomSheet onClose={() => setOpen(false)} open={open} title="Who are you cooking for?">
        <HouseholdPicker onChange={setDraft} value={draft} />
        <Button className="mt-4 h-[50px] w-full" onClick={apply}>
          Update amounts
        </Button>
      </BottomSheet>
    </div>
  )
}
