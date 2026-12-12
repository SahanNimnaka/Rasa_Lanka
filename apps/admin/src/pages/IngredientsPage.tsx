import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { catalogImageService, ingredientService } from '../services/management'
import { toFormErrors } from '../services/api'
import { useAuth } from '../context/authContext'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Badge } from '../components/ui/Badge'
import { ImageUpload, Thumb } from '../components/ui/ImageUpload'
import { humanize, statusTone } from '../utils/format'
import { Pagination } from '../components/ui/Pagination'
import { PageHeader } from '../components/ui/PageHeader'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { can } from '../utils/permissions'
import type { IngredientInput, ManagedIngredient } from '../types/management'

const EMPTY: Required<IngredientInput> = { canonical_name: '', description: '', status: 'active' }

export function IngredientsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<ManagedIngredient | 'new' | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<ManagedIngredient | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['ingredients', search, page],
    queryFn: () => ingredientService.list({ search: search || undefined, page, per_page: 20 }),
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['ingredients'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboardStats'] })
  }

  const save = useMutation({
    mutationFn: async (values: Required<IngredientInput>) => {
      if (editing === 'new' || !editing) {
        const created = await ingredientService.create(values)
        // A photo picked before the ingredient existed is uploaded now.
        if (pendingPhoto && created?.id) {
          await catalogImageService.uploadIngredient(created.id, pendingPhoto)
        }
        return created
      }
      return ingredientService.update(editing.id, values)
    },
    onSuccess: () => {
      setNotice(editing === 'new' ? 'Ingredient added.' : 'Ingredient updated.')
      setEditing(null)
      refresh()
    },
    onError: (err) => {
      const mapped = toFormErrors(err, 'Could not save this ingredient.')
      if (mapped.normalized_name) mapped.canonical_name = 'An ingredient with this name already exists.'
      setErrors(mapped)
    },
  })

  const remove = useMutation({
    mutationFn: (target: ManagedIngredient) => ingredientService.remove(target.id),
    onSuccess: () => {
      setNotice('Ingredient deleted.')
      refresh()
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Could not delete.'))[0]),
  })

  const open = (target: ManagedIngredient | 'new') => {
    setErrors({})
    setPendingPhoto(null)
    setPhotoUrl(target === 'new' ? null : target.image_url ?? null)
    setForm(
      target === 'new'
        ? EMPTY
        : {
            canonical_name: target.canonical_name,
            description: target.description ?? '',
            status: target.status === 'inactive' ? 'inactive' : 'active',
          },
    )
    setEditing(target)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate(form)
  }

  return (
    <div>
      <PageHeader
        actions={
          can(user, 'ingredients.create') && (
            <Button onClick={() => open('new')}>
              <Plus className="h-4 w-4" /> Add ingredient
            </Button>
          )
        }
        subtitle="The ingredient list used by recipes and the photo recognition"
        title="Ingredients"
      />
      {notice && (
        <div className="mb-4 rounded-control border border-light-border bg-accent px-4 py-2 text-sm">{notice}</div>
      )}
      <Card className="mb-4">
        <Input
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder="Search ingredients"
          value={search}
        />
      </Card>
      <Card className="overflow-x-auto p-0 sm:p-0">
        {isLoading ? (
          <div className="py-12">
            <LoadingIndicator label="Loading ingredients..." />
          </div>
        ) : error ? (
          <p className="p-6 text-destructive">Could not load ingredients.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-light-border bg-accent/60 text-xs uppercase text-muted">
              <tr>
                <th className="w-16 px-4 py-3">Photo</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((row) => (
                <tr className="border-b border-light-border last:border-0 hover:bg-accent/40" key={row.id}>
                  <td className="px-4 py-2">
                    <Thumb alt={row.canonical_name} src={row.image_url} />
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">{row.canonical_name}</td>
                  <td className="max-w-md truncate px-4 py-3 text-muted">{row.description || '—'}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(row.status)}>{humanize(row.status ?? 'active')}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {can(user, 'ingredients.update') && (
                        <Button aria-label={`Edit ${row.canonical_name}`} onClick={() => open(row)} size="sm" variant="ghost">
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {can(user, 'ingredients.delete') && (
                        <Button aria-label={`Delete ${row.canonical_name}`} onClick={() => setDeleting(row)} size="sm" variant="ghost">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {data?.data.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-muted" colSpan={5}>
                    No ingredients found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </Card>
      <Pagination onPage={setPage} pagination={data?.pagination} />

      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add ingredient' : 'Edit ingredient'}>
        <form noValidate onSubmit={submit}>
          <ImageUpload
            busy={photoBusy}
            disabled={!can(user, editing === 'new' ? 'ingredients.create' : 'ingredients.update')}
            hint={editing === 'new' ? 'Saved together with the ingredient. JPG, PNG, WebP or GIF, up to 5 MB.' : undefined}
            imageUrl={photoUrl}
            label="Ingredient photo"
            onRemove={async () => {
              if (editing === 'new' || !editing) {
                setPendingPhoto(null)
                return
              }
              setPhotoBusy(true)
              try {
                await catalogImageService.removeIngredient(editing.id)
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
                setPhotoUrl(await catalogImageService.uploadIngredient(editing.id, file))
                refresh()
              } catch (err) {
                throw new Error(Object.values(toFormErrors(err, 'Could not upload this photo.'))[0], { cause: err })
              } finally {
                setPhotoBusy(false)
              }
            }}
            pendingFile={pendingPhoto}
          />
          <Input
            error={errors.canonical_name}
            label="Name"
            onChange={(e) => setForm({ ...form, canonical_name: e.target.value })}
            value={form.canonical_name}
          />
          <Input
            error={errors.description}
            label="Description"
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            value={form.description ?? ''}
          />
          <Select
            label="Status"
            onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            value={form.status}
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
        description={`Delete ${deleting?.canonical_name ?? 'this ingredient'}? Ingredients used by recipes can't be deleted; set them to Inactive instead.`}
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
        title="Delete ingredient?"
      />
    </div>
  )
}
