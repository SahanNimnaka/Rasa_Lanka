import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Save, Trash2 } from 'lucide-react'
import { roleService } from '../services/management'
import { toFormErrors } from '../services/api'
import { useAuth } from '../context/authContext'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Badge } from '../components/ui/Badge'
import { PageHeader } from '../components/ui/PageHeader'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { can } from '../utils/permissions'
import type { ManagedRole } from '../types/management'

function groupOf(key: string): string {
  return key.split('.')[0]
}

export function RolesPage() {
  const { user } = useAuth()
  const canManage = can(user, 'roles.manage')
  const queryClient = useQueryClient()
  const [drafts, setDrafts] = useState<Record<string, string[]>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [newRole, setNewRole] = useState({ key: '', label: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data, isLoading, error } = useQuery({ queryKey: ['roles'], queryFn: roleService.list })

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['roles'] })

  const savePermissions = useMutation({
    mutationFn: (role: ManagedRole) => roleService.update(role.key, { permissions: drafts[role.key] }),
    onSuccess: (role) => {
      setDrafts((current) => {
        const next = { ...current }
        delete next[role.key]
        return next
      })
      setNotice(`Saved permissions for ${role.label}.`)
      refresh()
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Could not save.'))[0]),
  })

  const create = useMutation({
    mutationFn: () => roleService.create({ ...newRole, is_admin: true, permissions: ['dashboard.view', 'admin.profile.view', 'admin.profile.update'] }),
    onSuccess: (role) => {
      setCreating(false)
      setNewRole({ key: '', label: '' })
      setNotice(`Created role ${role.label}. Tick its permissions below.`)
      refresh()
    },
    onError: (err) => setErrors(toFormErrors(err, 'Could not create the role.')),
  })

  const remove = useMutation({
    mutationFn: (role: ManagedRole) => roleService.remove(role.key),
    onSuccess: () => {
      setNotice('Role deleted.')
      refresh()
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Could not delete.'))[0]),
  })

  if (isLoading) return <LoadingIndicator label="Loading roles..." />
  if (error || !data) return <p className="text-destructive">Could not load roles.</p>

  const adminRoles = data.roles.filter((role) => role.is_admin)
  const groups = Array.from(new Set(data.permissions.map((p) => groupOf(p.key))))

  const current = (role: ManagedRole) =>
    role.key === 'super_admin' ? data.permissions.map((p) => p.key) : (drafts[role.key] ?? role.permissions)

  const toggle = (role: ManagedRole, key: string) => {
    const list = current(role)
    setDrafts({
      ...drafts,
      [role.key]: list.includes(key) ? list.filter((k) => k !== key) : [...list, key],
    })
  }

  const submitNewRole = (event: FormEvent) => {
    event.preventDefault()
    setErrors({})
    create.mutate()
  }

  return (
    <div>
      <PageHeader
        actions={
          canManage && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> New role
            </Button>
          )
        }
        subtitle="Choose exactly what each admin role is allowed to do"
        title="Roles & permissions"
      />
      {notice && (
        <div className="mb-4 rounded-control border border-light-border bg-accent px-4 py-2 text-sm">{notice}</div>
      )}

      <Card className="overflow-x-auto p-0 sm:p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-light-border bg-accent/60">
            <tr>
              <th className="px-4 py-3 text-xs uppercase text-muted">Permission</th>
              {adminRoles.map((role) => (
                <th className="px-4 py-3 text-center" key={role.key}>
                  <p className="font-semibold text-foreground">{role.label}</p>
                  <p className="text-xs font-normal text-muted">{role.users_count} user{role.users_count === 1 ? '' : 's'}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <PermissionGroup
                adminRoles={adminRoles}
                canManage={canManage}
                current={current}
                group={group}
                key={group}
                permissions={data.permissions.filter((p) => groupOf(p.key) === group)}
                toggle={toggle}
              />
            ))}
            <tr>
              <td className="px-4 py-3" />
              {adminRoles.map((role) => (
                <td className="px-4 py-3 text-center" key={role.key}>
                  {role.key === 'super_admin' ? (
                    <Badge tone="brand">Always everything</Badge>
                  ) : canManage ? (
                    <div className="flex justify-center gap-1">
                      <Button
                        disabled={!drafts[role.key] || savePermissions.isPending}
                        onClick={() => savePermissions.mutate(role)}
                        size="sm"
                      >
                        <Save className="h-4 w-4" /> Save
                      </Button>
                      {!role.built_in && (
                        <Button aria-label={`Delete ${role.label}`} onClick={() => remove.mutate(role)} size="sm" variant="ghost">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  ) : null}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Card>

      <Modal isOpen={creating} onClose={() => setCreating(false)} title="New admin role">
        <form noValidate onSubmit={submitNewRole}>
          <Input
            error={errors.label}
            label="Name"
            onChange={(e) =>
              setNewRole({
                label: e.target.value,
                key: e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''),
              })
            }
            placeholder="e.g. Recipe Editor"
            value={newRole.label}
          />
          <Input error={errors.key} label="Key" onChange={(e) => setNewRole({ ...newRole, key: e.target.value })} value={newRole.key} />
          {errors._form && <p className="mb-4 text-sm text-destructive">{errors._form}</p>}
          <div className="flex justify-end gap-2">
            <Button onClick={() => setCreating(false)} variant="ghost">
              Cancel
            </Button>
            <Button disabled={create.isPending} type="submit">
              Create role
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function PermissionGroup({
  group,
  permissions,
  adminRoles,
  current,
  toggle,
  canManage,
}: {
  group: string
  permissions: Array<{ key: string; description: string | null }>
  adminRoles: ManagedRole[]
  current: (role: ManagedRole) => string[]
  toggle: (role: ManagedRole, key: string) => void
  canManage: boolean
}) {
  return (
    <>
      <tr className="bg-accent/30">
        <td className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-terracotta" colSpan={adminRoles.length + 1}>
          {group.replace(/_/g, ' ')}
        </td>
      </tr>
      {permissions.map((permission) => (
        <tr className="border-b border-light-border" key={permission.key}>
          <td className="px-4 py-2">
            <p className="font-mono text-xs text-foreground">{permission.key}</p>
            {permission.description && <p className="text-xs text-muted">{permission.description}</p>}
          </td>
          {adminRoles.map((role) => (
            <td className="px-4 py-2 text-center" key={role.key}>
              <input
                aria-label={`${role.label}: ${permission.key}`}
                checked={current(role).includes(permission.key)}
                className="h-4 w-4 accent-terracotta"
                disabled={!canManage || role.key === 'super_admin'}
                onChange={() => toggle(role, permission.key)}
                type="checkbox"
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
