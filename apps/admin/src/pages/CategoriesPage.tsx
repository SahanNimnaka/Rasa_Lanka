import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { categoryService } from '../services/management'
import { toFormErrors } from '../services/api'
import { useAuth } from '../context/authContext'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { PageHeader } from '../components/ui/PageHeader'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { can } from '../utils/permissions'
import type { ManagedCategory } from '../types/management'

interface FormState {
  name: string
  slug: string
  description: string
  sort_order: string
}

const EMPTY: FormState = { name: '', slug: '', description: '', sort_order: '' }

export function CategoriesPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<ManagedCategory | 'new' | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<ManagedCategory | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['adminCategories'],
    queryFn: categoryService.list,
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['adminCategories'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboardStats'] })
  }

  const save = useMutation({
    mutationFn: (values: FormState) => {
      const input = {
        name: values.name,
        description: values.description || null,
        ...(values.slug ? { slug: values.slug } : {}),
        ...(values.sort_order ? { sort_order: Number(values.sort_order) } : {}),
      }
      return editing === 'new' || !editing
        ? categoryService.create(input)
        : categoryService.update(editing.id, input)
    },
    onSuccess: () => {
      setNotice(editing === 'new' ? 'Category created.' : 'Category updated.')
      setEditing(null)
      refresh()
    },
    onError: (err) => setErrors(toFormErrors(err, 'Could not save this category.')),
  })

  const remove = useMutation({
    mutationFn: (target: ManagedCategory) => categoryService.remove(target.id),
    onSuccess: () => {
      setNotice('Category deleted.')
      refresh()
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Could not delete.'))[0]),
  })

  const open = (target: ManagedCategory | 'new') => {
    setErrors({})
    setForm(
      target === 'new'
        ? EMPTY
        : {
            name: target.name,
            slug: target.slug,
            description: target.description ?? '',
            sort_order: String(target.sort_order),
          },
    )
    setEditing(target)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate(form)
  }

  const max = Math.max(1, ...(data ?? []).map((c) => c.recipes_count))

  return (
    <div>
      <PageHeader
        actions={
          can(user, 'categories.create') && (
            <Button onClick={() => open('new')}>
              <Plus className="h-4 w-4" /> Add category
            </Button>
          )
        }
        subtitle="Recipe groups shown in the customer app"
        title="Categories"
      />
      {notice && (
        <div className="mb-4 rounded-control border border-light-border bg-accent px-4 py-2 text-sm">{notice}</div>
      )}
      {isLoading ? (
        <LoadingIndicator label="Loading categories..." />
      ) : error ? (
        <p className="text-destructive">Could not load categories.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data?.map((category) => (
            <Card key={category.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-muted">#{category.sort_order} · {category.slug}</p>
                  <h2 className="text-lg font-semibold text-foreground">{category.name}</h2>
                </div>
                <div className="flex gap-1">
                  {can(user, 'categories.update_display') && (
                    <Button aria-label={`Edit ${category.name}`} onClick={() => open(category)} size="sm" variant="ghost">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  )}
                  {can(user, 'categories.delete') && (
                    <Button aria-label={`Delete ${category.name}`} onClick={() => setDeleting(category)} size="sm" variant="ghost">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
              <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted">{category.description || 'No description yet.'}</p>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs text-muted">
                  <span>Recipes</span>
                  <span className="font-semibold text-foreground">{category.recipes_count}</span>
                </div>
                <div className="h-2 rounded-full bg-accent">
                  <div
                    className="h-2 rounded-full bg-leaf"
                    style={{ width: `${(category.recipes_count / max) * 100}%` }}
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add category' : 'Edit category'}>
        <form noValidate onSubmit={submit}>
          <Input error={errors.name} label="Name" onChange={(e) => setForm({ ...form, name: e.target.value })} value={form.name} />
          <Input
            error={errors.slug}
            label="Slug (optional)"
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder="made from the name if empty"
            value={form.slug}
          />
          <Input
            error={errors.description}
            label="Description"
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            value={form.description}
          />
          <Input
            error={errors.sort_order}
            label="Display order (optional)"
            min={1}
            onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
            type="number"
            value={form.sort_order}
          />
          {errors._form && <p className="mb-4 text-sm text-destructive">{errors._form}</p>}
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
        confirmLabel="Delete"
        description={`Delete ${deleting?.name ?? 'this category'}? Only empty categories can be deleted.`}
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
        title="Delete category?"
      />
    </div>
  )
}
