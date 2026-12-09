import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ToggleSwitch } from '../../components/ui/ToggleSwitch'
import { useAppState } from '../../context/appStateStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { APP_VERSION } from '../../services/appStateService'
import type { AppLanguage } from '../../types/appState'

export function SettingsScreen() {
  const goBack = useNavigateBack('/profile')
  const { clearHistory, settings, updateSettings } = useAppState()
  const [showClearConfirmation, setShowClearConfirmation] = useState(false)
  const [status, setStatus] = useState('')

  function handleClearHistory() {
    clearHistory()
    setShowClearConfirmation(false)
    setStatus('History cleared.')
  }

  return (
    <MobileScreen aria-labelledby="settings-title" className="pb-12">
      <ScreenHeader className="pt-[50px]" onBack={goBack} />

      <h1
        className="mt-[6px] font-display text-[1.75rem] leading-tight"
        id="settings-title"
      >
        Settings
      </h1>

      <div className="mt-[41px] grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.7fr)] lg:items-start">
        <div className="paper-panel divide-y divide-light-border overflow-hidden rounded-card">
          <div className="flex items-center justify-between gap-4 px-4 py-[25px]">
            <h2 className="font-display text-[1rem] font-semibold text-dark-text">
              Notifications
            </h2>
            <ToggleSwitch
              checked={settings.notificationsEnabled}
              label="Notifications"
              onChange={(checked) =>
                updateSettings({ notificationsEnabled: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-[25px]">
            <h2 className="font-display text-[1rem] font-semibold text-dark-text">
              Dark Mode
            </h2>
            <ToggleSwitch
              checked={settings.darkMode}
              label="Dark Mode"
              onChange={(checked) => updateSettings({ darkMode: checked })}
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-[25px]">
            <div className="min-w-0">
              <label
                className="block font-display text-[1rem] font-semibold text-dark-text"
                htmlFor="language-select"
              >
                Language
              </label>
              <select
                className="mt-[9px] max-w-full appearance-none bg-transparent pr-2 text-[13px] font-semibold text-secondary-text focus:outline-none"
                id="language-select"
                onChange={(event) =>
                  updateSettings({
                    language: event.target.value as AppLanguage,
                  })
                }
                value={settings.language}
              >
                <option value="English">English</option>
                <option value="Sinhala">Sinhala</option>
                <option value="Tamil">Tamil</option>
              </select>
            </div>
            <ChevronRight
              aria-hidden="true"
              className="shrink-0 text-terracotta"
              size={18}
            />
          </div>
        </div>

        <p className="sr-only">Full translations are not available yet.</p>

        <div className="mt-0">
          {!showClearConfirmation ? (
            <Button
              className="h-[46px] w-full text-sm"
              onClick={() => setShowClearConfirmation(true)}
              size="lg"
              variant="secondary"
            >
              Clear History
            </Button>
          ) : (
            <Card
              className="rounded-card border-chilli-red/40 bg-chilli-red/5 shadow-none"
              role="alertdialog"
            >
              <h2 className="font-display text-base font-semibold">
                Clear all history?
              </h2>
              <p className="mt-2 text-sm leading-6 text-secondary-text">
                This removes every recipe from this local history list.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Button
                  onClick={() => setShowClearConfirmation(false)}
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button onClick={handleClearHistory} variant="danger">
                  Clear history
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {status}
      </p>

      <section className="mt-[139px]" aria-labelledby="version-title">
        <h2
          className="font-display text-[1rem] font-semibold text-dark-text"
          id="version-title"
        >
          Application version
        </h2>
        <p className="mt-1 text-[13px] text-secondary-text">
          Version {APP_VERSION}
        </p>
      </section>
    </MobileScreen>
  )
}
