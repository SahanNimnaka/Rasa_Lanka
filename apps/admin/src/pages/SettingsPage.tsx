import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { settingsService } from '../services'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { toApiError } from '../services/api'

const SETTING_DEFINITIONS: Array<{
  key: string
  label: string
  description: string
  type: 'text' | 'boolean' | 'number' | 'select'
  options?: Array<{ value: string; label: string }>
}> = [
  {
    key: 'site_name',
    label: 'Site name',
    description: 'Display name of the site.',
    type: 'text',
  },
  {
    key: 'maintenance_mode',
    label: 'Maintenance mode',
    description: 'Whether the site is in maintenance mode.',
    type: 'boolean',
    options: [
      { value: 'true', label: 'Enabled' },
      { value: 'false', label: 'Disabled' },
    ],
  },
  {
    key: 'recipe_publish_default',
    label: 'Default recipe publication status',
    description: 'Default publication status for newly created recipes.',
    type: 'select',
    options: [
      { value: 'draft', label: 'Draft' },
      { value: 'published', label: 'Published' },
    ],
  },
  {
    key: 'max_upload_size_mb',
    label: 'Max upload size (MB)',
    description: 'Maximum upload size in megabytes.',
    type: 'number',
  },
]

export function SettingsPage() {
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ['settings'],
    queryFn: settingsService.list,
  })

  const [savingKeys, setSavingKeys] = useState<Set<string>>(new Set())
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading settings..." />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Failed to load settings.</p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </Card>
    )
  }

  const settings = data ?? {}

  const updateSetting = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      settingsService.update(key, value),
    onMutate: () => {
      setErrors({})
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      setErrors({})
      setSavingKeys((prev) => {
        const next = new Set(prev)
        next.delete(variables.key)
        return next
      })
    },
    onError: (caughtError, variables) => {
      setSavingKeys((prev) => {
        const next = new Set(prev)
        next.delete(variables.key)
        return next
      })
      const apiError = toApiError(caughtError)
      setErrors((prev) => ({
        ...prev,
        [variables.key]: apiError.message,
      }))
    },
  })

  function handleUpdate(key: string, value: string) {
    setSavingKeys((prev) => new Set([...prev, key]))
    updateSetting.mutate({ key, value })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted">
          Manage non-sensitive site configuration. Changes are logged to the
          audit trail.
        </p>
      </div>

      <Card>
        {SETTING_DEFINITIONS.map((def) => {
          const currentValue = settings[def.key] ?? ''
          const isSaving = savingKeys.has(def.key)
          const error = errors[def.key]

          return (
            <div key={def.key} className="border-b border-light-border pb-6 last:border-0 last:pb-0">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="font-medium text-foreground">{def.label}</h3>
                  <p className="text-xs text-muted">{def.description}</p>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-80">
                  {def.type === 'boolean' && (
                    <select
                      value={currentValue === 'true' ? 'true' : 'false'}
                      onChange={(e) =>
                        handleUpdate(def.key, e.target.value)
                      }
                      disabled={isSaving}
                      className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {def.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                  {def.type === 'select' && (
                    <select
                      value={currentValue}
                      onChange={(e) => handleUpdate(def.key, e.target.value)}
                      disabled={isSaving}
                      className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {def.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                  {(def.type === 'text' || def.type === 'number') && (
                    <Input
                      label={def.label}
                      value={currentValue}
                      onChange={(e) => handleUpdate(def.key, e.target.value)}
                      disabled={isSaving}
                      error={error}
                      placeholder={def.type === 'number' ? '0' : undefined}
                    />
                  )}
                  {isSaving && (
                    <span className="text-xs text-muted animate-pulse">
                      Saving…
                    </span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </Card>
    </div>
  )
}
