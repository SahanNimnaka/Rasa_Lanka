import { useState } from 'react'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { ChoiceChip } from '../../components/ui/ChoiceChip'
import { useAppState } from '../../context/appStateStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import type {
  CookingPreferences,
  CuisineType,
  DietaryPreference,
  SpiceLevel,
} from '../../types/appState'

const DIETARY_OPTIONS: DietaryPreference[] = ['none', 'vegan', 'vegetarian']
const SPICE_OPTIONS: SpiceLevel[] = ['mild', 'medium', 'spicy']
const CUISINE_OPTIONS: CuisineType[] = ['Sri Lankan', 'Other Asian']

const DIETARY_LABELS: Record<DietaryPreference, string> = {
  none: 'None',
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
}

const SPICE_LABELS: Record<SpiceLevel, string> = {
  mild: 'Mild',
  medium: 'Medium',
  spicy: 'Spicy',
}

function validatePreferences(preferences: CookingPreferences): string | null {
  if (!DIETARY_OPTIONS.includes(preferences.dietary)) {
    return 'Choose a dietary preference.'
  }
  if (!SPICE_OPTIONS.includes(preferences.spice)) {
    return 'Choose a spice level.'
  }
  if (!CUISINE_OPTIONS.includes(preferences.cuisine)) {
    return 'Choose a preferred cuisine.'
  }
  return null
}

export function CookingPreferencesScreen() {
  const goBack = useNavigateBack('/profile')
  const { preferences, updatePreferences } = useAppState()
  const [draft, setDraft] = useState<CookingPreferences>(() => ({
    ...preferences,
  }))
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  function savePreferences() {
    const validationError = validatePreferences(draft)
    if (validationError) {
      setError(validationError)
      setStatus('')
      return
    }
    updatePreferences(draft)
    setError('')
    setStatus('Preferences saved locally.')
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="preferences-title" className="pb-12">
      <ScreenHeader className="pt-[50px]" onBack={goBack} />

      <h1
        className="mt-[4px] font-display text-[1.75rem] leading-tight"
        id="preferences-title"
      >
        Cooking Preferences
      </h1>
      <p className="mt-[29px] text-[13px] leading-5 text-secondary-text">
        Choose how you like to cook.
      </p>

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8">
        <section aria-labelledby="dietary-title" className="mt-[41px] lg:mt-0">
          <h2
            className="font-display text-[1rem] font-semibold"
            id="dietary-title"
          >
            Dietary Preference
          </h2>
          <div
            aria-label="Dietary preference"
            className="mt-[19px] grid grid-cols-3 gap-2"
            role="group"
          >
            {DIETARY_OPTIONS.map((option) => (
              <ChoiceChip
                key={option}
                label={DIETARY_LABELS[option]}
                onClick={() => {
                  setDraft((current) => ({ ...current, dietary: option }))
                  setError('')
                }}
                selected={draft.dietary === option}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="spice-title" className="mt-[58px]">
          <h2
            className="font-display text-[1rem] font-semibold"
            id="spice-title"
          >
            Spice Level
          </h2>
          <div
            aria-label="Spice level"
            className="mt-[17px] grid grid-cols-3 gap-2"
            role="group"
          >
            {SPICE_OPTIONS.map((option) => (
              <ChoiceChip
                key={option}
                label={SPICE_LABELS[option]}
                onClick={() => {
                  setDraft((current) => ({ ...current, spice: option }))
                  setError('')
                }}
                selected={draft.spice === option}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="cuisine-title" className="mt-[58px] lg:mt-0">
          <h2
            className="font-display text-[1rem] font-semibold"
            id="cuisine-title"
          >
            Preferred Cuisine
          </h2>
          <div
            aria-label="Preferred cuisine"
            className="mt-[16px] grid grid-cols-2 gap-2"
            role="group"
          >
            {CUISINE_OPTIONS.map((option) => (
              <ChoiceChip
                key={option}
                label={option}
                onClick={() => {
                  setDraft((current) => ({ ...current, cuisine: option }))
                  setError('')
                }}
                selected={draft.cuisine === option}
              />
            ))}
          </div>
        </section>
      </div>

      {error && (
        <p className="mt-6 text-sm font-medium text-chilli-red" role="alert">
          {error}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {status}
      </p>

      <Button
        className="mt-[159px] h-[46px] w-full text-sm"
        onClick={savePreferences}
        size="lg"
        variant="ink"
      >
        Save Preferences
      </Button>
    </MobileScreen>
  )
}
