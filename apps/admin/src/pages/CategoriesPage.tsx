import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ImageIcon, Pencil, Plus, Trash2 } from 'lucide-react'
import { catalogImageService, categoryService } from '../services/management'
import { toFormErrors } from '../services/api'
import { useAuth } from '../context/authContext'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { PageHeader } from '../components/ui/PageHeader'
import { ImageUpload } from '../components/ui/ImageUpload'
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
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['adminCategories'],
    queryFn: categoryService.list,
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['adminCategories'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboardStats'] })
  }

  const save = useMutation({
    mutationFn: async (values: FormState) => {
      const input = {
        name: values.name,
        description: values.description || null,
        ...(values.slug ? { slug: values.slug } : {}),
        ...(values.sort_order ? { sort_order: Number(values.sort_order) } : {}),
      }
      if (editing === 'new' || !editing) {
        const created = await categoryService.create(input)
        if (pendingPhoto && created?.id) {
          await catalogImageService.uploadCategory(created.id, pendingPhoto)
        }
        return created
      }
      return categoryService.update(editing.id, input)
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
    setPendingPhoto(null)
    setPhotoUrl(target === 'new' ? null : target.image_url ?? null)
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
            <Card className="overflow-hidden" key={category.id}>
              <div className="-mx-4 -mt-4 mb-4 flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-accent to-light-border sm:-mx-5 sm:-mt-5">
                {category.image_url ? (
                  <img alt={category.name} className="h-full w-full object-cover" loading="lazy" src={category.image_url} />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-muted">
                    <ImageIcon aria-hidden className="h-8 w-8" />
                    <span className="text-xs">No photo yet</span>
                  </div>
                )}
              </div>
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
          <ImageUpload
            busy={photoBusy}
            disabled={!can(user, editing === 'new' ? 'categories.create' : 'categories.update_display')}
            hint={editing === 'new' ? 'Saved together with the category. JPG, PNG, WebP or GIF, up to 5 MB.' : undefined}
            imageUrl={photoUrl}
            label="Category photo"
            onRemove={async () => {
              if (editing === 'new' || !editing) {
                setPendingPhoto(null)
                return
              }
              setPhotoBusy(true)
              try {
                await catalogImageService.removeCategory(editing.id)
                setPhotoUrl(null)
                refresh()
              } finally {
                setPhotoBusy(false)
              }
            }}
            onSelect={async (file) => {
              if (editing === 'new' || !editing) {
                setPendingPhoto(file)
                return
              }
              setPhotoBusy(true)
              try {
                setPhotoUrl(await catalogImageService.uploadCategory(editing.id, file))
                refresh()
              } catch (err) {
                throw new Error(Object.values(toFormErrors(err, 'Could not upload this photo.'))[0], { cause: err })
              } finally {
                setPhotoBusy(false)
              }
            }}
            pendingFile={pendingPhoto}
          />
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
