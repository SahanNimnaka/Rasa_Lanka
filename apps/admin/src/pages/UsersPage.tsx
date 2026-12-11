import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, ShieldCheck, Trash2, UserCheck, UserX } from 'lucide-react'
import { roleService, userService } from '../services/management'
import { toFormErrors } from '../services/api'
import { useAuth } from '../context/authContext'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Badge } from '../components/ui/Badge'
import { humanize, statusTone } from '../utils/format'
import { Pagination } from '../components/ui/Pagination'
import { PageHeader } from '../components/ui/PageHeader'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { can, formatDate } from '../utils/permissions'
import type { ManagedUser, UserFilters, UserInput } from '../types/management'

type FormState = {
  name: string
  email: string
  password: string
  role: string
  account_status: 'active' | 'suspended'
}

const EMPTY_FORM: FormState = {
  name: '',
  email: '',
  password: '',
  role: 'customer',
  account_status: 'active',
}

export function UsersPage() {
  const { user: me } = useAuth()
  const canManage = can(me, 'users.manage')
  const queryClient = useQueryClient()

  const [filters, setFilters] = useState<UserFilters>({ page: 1 })
  const [editing, setEditing] = useState<ManagedUser | 'new' | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<ManagedUser | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['users', filters],
    queryFn: () => userService.list(filters),
  })

  const { data: roleData } = useQuery({
    queryKey: ['roles'],
    queryFn: roleService.list,
    enabled: can(me, 'roles.view'),
  })

  const roleOptions = (roleData?.roles ?? [
    { key: 'customer', label: 'Customer' },
    { key: 'super_admin', label: 'Super Admin' },
    { key: 'content_admin', label: 'Content Admin' },
    { key: 'support_admin', label: 'Support Admin' },
  ]).map((role) => ({ value: role.key, label: role.label }))

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['users'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboardStats'] })
  }

  const save = useMutation({
    mutationFn: async (values: FormState) => {
      const input: UserInput = {
        name: values.name,
        email: values.email,
        role: values.role,
        account_status: values.account_status,
      }
      if (values.password) input.password = values.password
      if (editing === 'new') return userService.create(input)
      if (editing) return userService.update(editing.id, input)
      return undefined
    },
    onSuccess: () => {
      setNotice(editing === 'new' ? 'User created.' : 'User updated.')
      setEditing(null)
      refresh()
    },
    onError: (err) => setErrors(toFormErrors(err, 'Could not save this user.')),
  })

  const toggleStatus = useMutation({
    mutationFn: (target: ManagedUser) =>
      userService.update(target.id, {
        account_status: target.account_status === 'suspended' ? 'active' : 'suspended',
      }),
    onSuccess: (updated) => {
      setNotice(`${updated.name} is now ${updated.account_status}.`)
      refresh()
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Action failed.'))[0]),
  })

  const remove = useMutation({
    mutationFn: (target: ManagedUser) => userService.remove(target.id),
    onSuccess: () => {
      setNotice('User deleted.')
      refresh()
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Could not delete.'))[0]),
  })

  const openForm = (target: ManagedUser | 'new') => {
    setErrors({})
    setForm(
      target === 'new'
        ? EMPTY_FORM
        : {
            name: target.name,
            email: target.email,
            password: '',
            role: target.role,
            account_status: target.account_status === 'suspended' ? 'suspended' : 'active',
          },
    )
    setEditing(target)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setErrors({})
    save.mutate(form)
  }

  const setFilter = (patch: Partial<UserFilters>) =>
    setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }))

  return (
    <div>
      <PageHeader
        actions={
          canManage && (
            <Button onClick={() => openForm('new')}>
              <Plus className="h-4 w-4" /> Add user
            </Button>
          )
        }
        subtitle="Every customer and admin account in RasaLanka"
        title="Users"
      />

      {notice && (
        <div className="mb-4 rounded-control border border-light-border bg-accent px-4 py-2 text-sm text-foreground">
          {notice}
        </div>
      )}

      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <Input
            className="mb-0"
            onChange={(e) => setFilter({ search: e.target.value || undefined })}
            placeholder="Search name or email"
            value={filters.search ?? ''}
          />
          <Select
            aria-label="Account type"
            onChange={(e) =>
              setFilter({ type: (e.target.value || undefined) as UserFilters['type'] })
            }
            options={[
              { value: '', label: 'All accounts' },
              { value: 'customer', label: 'Customers' },
              { value: 'admin', label: 'Admins' },
            ]}
            value={filters.type ?? ''}
          />
          <Select
            aria-label="Role"
            onChange={(e) => setFilter({ role: e.target.value || undefined })}
            options={[{ value: '', label: 'Any role' }, ...roleOptions]}
            value={filters.role ?? ''}
          />
          <Select
            aria-label="Status"
            onChange={(e) =>
              setFilter({
                account_status: (e.target.value || undefined) as UserFilters['account_status'],
              })
            }
            options={[
              { value: '', label: 'Any status' },
              { value: 'active', label: 'Active' },
              { value: 'suspended', label: 'Suspended' },
              { value: 'pending_deletion', label: 'Pending deletion' },
            ]}
            value={filters.account_status ?? ''}
          />
        </div>
      </Card>

      <Card className="overflow-x-auto p-0 sm:p-0">
        {isLoading ? (
          <div className="py-12">
            <LoadingIndicator label="Loading users..." />
          </div>
        ) : error ? (
          <p className="p-6 text-destructive">Could not load users.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-light-border bg-accent/60 text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Activity</th>
                <th className="px-4 py-3">Joined</th>
                {canManage && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data?.data.map((row) => {
                const isMe = row.id === me?.id
                return (
                  <tr className="border-b border-light-border last:border-0 hover:bg-accent/40" key={row.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta/10 font-semibold text-terracotta">
                          {row.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-medium text-foreground">
                            {row.name} {isMe && <span className="text-xs text-muted">(you)</span>}
                          </p>
                          <p className="text-xs text-muted">{row.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={row.is_admin ? 'brand' : 'slate'}>
                        {row.is_admin && <ShieldCheck className="mr-1 h-3 w-3" />}
                        {row.role_label ?? humanize(row.role)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(row.account_status)}>{humanize(row.account_status)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {row.saved_recipes_count ?? 0} saved · {row.recipe_history_count ?? 0} viewed
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{formatDate(row.created_at)}</td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button aria-label={`Edit ${row.name}`} onClick={() => openForm(row)} size="sm" variant="ghost">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {!isMe && (
                            <Button
                              aria-label={row.account_status === 'suspended' ? `Reactivate ${row.name}` : `Suspend ${row.name}`}
                              disabled={toggleStatus.isPending}
                              onClick={() => toggleStatus.mutate(row)}
                              size="sm"
                              variant="ghost"
                            >
                              {row.account_status === 'suspended' ? (
                                <UserCheck className="h-4 w-4 text-success" />
                              ) : (
                                <UserX className="h-4 w-4 text-warning" />
                              )}
                            </Button>
                          )}
                          {!isMe && (
                            <Button aria-label={`Delete ${row.name}`} onClick={() => setDeleting(row)} size="sm" variant="ghost">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
              {data?.data.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-muted" colSpan={6}>
                    No users match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </Card>
      <Pagination onPage={(page) => setFilter({ page })} pagination={data?.pagination} />

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add user' : 'Edit user'}
      >
        <form noValidate onSubmit={submit}>
          <Input
            error={errors.name}
            label="Name"
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            value={form.name}
          />
          <Input
            error={errors.email}
            label="Email"
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            type="email"
            value={form.email}
          />
          <Input
            autoComplete="new-password"
            error={errors.password}
            label={editing === 'new' ? 'Password' : 'New password (leave empty to keep)'}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            type="password"
            value={form.password}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              disabled={editing !== 'new' && editing?.id === me?.id}
              error={errors.role}
              label="Role"
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              options={roleOptions}
              value={form.role}
            />
            <Select
              disabled={editing !== 'new' && editing?.id === me?.id}
              error={errors.account_status}
              label="Status"
              onChange={(e) =>
                setForm({ ...form, account_status: e.target.value as FormState['account_status'] })
              }
              options={[
                { value: 'active', label: 'Active' },
                { value: 'suspended', label: 'Suspended' },
              ]}
              value={form.account_status}
            />
          </div>
          {(errors._form || errors.user) && (
            <p className="mb-4 text-sm text-destructive">{errors._form ?? errors.user}</p>
          )}
          <div className="flex justify-end gap-2">
            <Button onClick={() => setEditing(null)} variant="ghost">
              Cancel
            </Button>
            <Button disabled={save.isPending} type="submit">
              {save.isPending ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        confirmLabel="Delete user"
        description={`This permanently deletes ${deleting?.name ?? 'this user'} and their saved recipes and history. It cannot be undone.`}
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
        title="Delete user?"
      />
    </div>
  )
}
