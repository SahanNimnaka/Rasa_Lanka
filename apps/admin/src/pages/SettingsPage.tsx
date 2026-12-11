import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { settingsService, profileService } from '../services/management'
import { toFormErrors } from '../services/api'
import { useAuth } from '../context/authContext'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { PageHeader } from '../components/ui/PageHeader'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { humanize } from '../utils/format'
import { can } from '../utils/permissions'
import type { SettingDefinition } from '../types/management'

export function SettingsPage() {
  const { user } = useAuth()
  return (
    <div>
      <PageHeader subtitle="Site options and your own account" title="Settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        {can(user, 'settings.view') && <SiteSettings canEdit={can(user, 'settings.update')} />}
        <div className="space-y-6">
          <ProfileForm />
          <PasswordForm />
        </div>
      </div>
    </div>
  )
}

function SiteSettings({ canEdit }: { canEdit: boolean }) {
  const queryClient = useQueryClient()
  const { data, isLoading, error } = useQuery({ queryKey: ['settings'], queryFn: settingsService.get })

  if (isLoading) return <LoadingIndicator label="Loading settings..." />
  if (error || !data) return <p className="text-destructive">Could not load settings.</p>

  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold">Site settings</h2>
      <div className="space-y-2">
        {Object.entries(data.definitions).map(([key, definition]) => (
          <SettingRow
            canEdit={canEdit}
            definition={definition}
            initial={data.values[key] ?? ''}
            key={key}
            name={key}
            onSaved={() => void queryClient.invalidateQueries({ queryKey: ['settings'] })}
          />
        ))}
      </div>
    </Card>
  )
}

function SettingRow({
  name,
  definition,
  initial,
  canEdit,
  onSaved,
}: {
  name: string
  definition: SettingDefinition
  initial: string
  canEdit: boolean
  onSaved: () => void
}) {
  const [value, setValue] = useState(initial)
  const [message, setMessage] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: () => settingsService.update(name, value),
    onSuccess: () => {
      setMessage('Saved')
      onSaved()
    },
    onError: (err) => setMessage(Object.values(toFormErrors(err, 'Could not save.'))[0]),
  })

  const options =
    definition.type === 'boolean'
      ? [
          { value: 'false', label: 'Off' },
          { value: 'true', label: 'On' },
        ]
      : name === 'recipe_publish_default'
        ? [
            { value: 'draft', label: 'Draft' },
            { value: 'published', label: 'Published' },
          ]
        : null

  return (
    <div className="rounded-control border border-light-border p-3">
      <p className="font-medium text-foreground">{humanize(name)}</p>
      <p className="mb-2 text-xs text-muted">{definition.description}</p>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          {options ? (
            <Select aria-label={name} disabled={!canEdit} onChange={(e) => setValue(e.target.value)} options={options} value={value} />
          ) : (
            <Input
              aria-label={name}
              disabled={!canEdit}
              onChange={(e) => setValue(e.target.value)}
              type={definition.type === 'integer' ? 'number' : 'text'}
              value={value}
            />
          )}
        </div>
        {canEdit && (
          <Button disabled={save.isPending || value === initial} onClick={() => save.mutate()}>
            Save
          </Button>
        )}
      </div>
      {message && <p className="text-xs text-muted">{message}</p>}
    </div>
  )
}

function ProfileForm() {
  const { user, fetchUser } = useAuth()
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const save = useMutation({
    mutationFn: () => profileService.update(form),
    onSuccess: async () => {
      setDone(true)
      await fetchUser()
    },
    onError: (err) => setErrors(toFormErrors(err, 'Could not save your profile.')),
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setErrors({})
    setDone(false)
    save.mutate()
  }

  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold">My profile</h2>
      <form noValidate onSubmit={submit}>
        <Input error={errors.name} label="Name" onChange={(e) => setForm({ ...form, name: e.target.value })} value={form.name} />
        <Input error={errors.email} label="Email" onChange={(e) => setForm({ ...form, email: e.target.value })} type="email" value={form.email} />
        {errors._form && <p className="mb-2 text-sm text-destructive">{errors._form}</p>}
        {done && <p className="mb-2 text-sm text-success">Profile saved.</p>}
        <Button disabled={save.isPending} type="submit">
          Save profile
        </Button>
      </form>
    </Card>
  )
}

function PasswordForm() {
  const empty = { current_password: '', password: '', password_confirmation: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const save = useMutation({
    mutationFn: () => profileService.changePassword(form),
    onSuccess: () => {
      setDone(true)
      setForm(empty)
    },
    onError: (err) => setErrors(toFormErrors(err, 'Could not change your password.')),
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setErrors({})
    setDone(false)
    save.mutate()
  }

  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold">Change password</h2>
      <form noValidate onSubmit={submit}>
        <Input
          autoComplete="current-password"
          error={errors.current_password}
          label="Current password"
          onChange={(e) => setForm({ ...form, current_password: e.target.value })}
          type="password"
          value={form.current_password}
        />
        <Input
          autoComplete="new-password"
          error={errors.password}
          label="New password"
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          type="password"
          value={form.password}
        />
        <Input
          autoComplete="new-password"
          error={errors.password_confirmation}
          label="Repeat new password"
          onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
          type="password"
          value={form.password_confirmation}
        />
        {errors._form && <p className="mb-2 text-sm text-destructive">{errors._form}</p>}
        {done && <p className="mb-2 text-sm text-success">Password changed.</p>}
        <Button disabled={save.isPending} type="submit">
          Change password
        </Button>
      </form>
    </Card>
  )
}
