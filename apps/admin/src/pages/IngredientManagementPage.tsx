import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ingredientService } from '../services'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { toApiError } from '../services/api'
import type { Ingredient } from '../types/admin'

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

function IngredientRow({
  ingredient,
  isEditing,
  onEdit,
  onSave,
  onCancel,
  onDelete,
  formErrors,
}: {
  ingredient: Ingredient
  isEditing: boolean
  onEdit: (id: number) => void
  onSave: (id: number, data: { canonical_name: string; normalized_name: string; description?: string | null; status?: string }) => void
  onCancel: () => void
  onDelete: (id: number, name: string) => void
  formErrors: Record<string, string>
}) {
  if (isEditing) {
    return (
      <tr key={`edit-${ingredient.id}`} className="border-b border-light-border hover:bg-accent/50 transition-colors">
        <td className="py-4" colSpan={4}>
          <form onSubmit={(e) => {
            e.preventDefault()
            const form = e.target as HTMLFormElement
            const formData = new FormData(form)
            onSave(ingredient.id, {
              canonical_name: formData.get('canonical_name') as string,
              normalized_name: formData.get('normalized_name') as string,
              description: formData.get('description') as string | null,
              status: formData.get('status') as 'active' | 'inactive',
            })
          }}>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-3">
              <Input
                label="Canonical name"
                name="canonical_name"
                defaultValue={ingredient.canonical_name}
                error={formErrors.canonical_name}
                required
              />
              <Input
                label="Normalized name"
                name="normalized_name"
                defaultValue={ingredient.normalized_name}
                error={formErrors.normalized_name}
                required
              />
              <Input
                label="Description"
                name="description"
                defaultValue={ingredient.description ?? ''}
              />
              <select
                name="status"
                value={ingredient.status}
                className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button type="submit" variant="secondary" size="sm">
                Save
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </td>
      </tr>
    )
  }

  return (
    <tr key={ingredient.id} className="border-b border-light-border hover:bg-accent/50 transition-colors">
      <td className="py-4 font-medium text-foreground">
        {ingredient.canonical_name}
      </td>
      <td className="py-4 text-muted">{ingredient.normalized_name}</td>
      <td className="py-4">
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-control text-xs font-medium border ${
          ingredient.status === 'active'
            ? 'bg-success/10 text-success border-success/20'
            : 'bg-muted text-muted border-muted'
        }`}>
          {ingredient.status}
        </span>
      </td>
      <td className="py-4 text-right">
        <Button variant="ghost" size="sm" onClick={() => onEdit(ingredient.id)}>
          Edit
        </Button>
        <Button variant="danger" size="sm" onClick={() => onDelete(ingredient.id, ingredient.canonical_name)}>
          Delete
        </Button>
      </td>
    </tr>
  )
}

export function IngredientManagementPage() {
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const { data, isLoading, error } = useQuery({
    queryKey: ['ingredients', search],
    queryFn: () =>
      ingredientService.list({ search: search || undefined }),
  })

  const createMutation = useMutation({
    mutationFn: (payload: {
      canonical_name: string
      normalized_name: string
      description?: string | null
      status?: 'active' | 'inactive'
    }) => ingredientService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] })
      setFormErrors({})
    },
    onError: (caughtError) => {
      const apiError = toApiError(caughtError)
      const details = apiError.details
      const flat: Record<string, string> = {}
      if (details) {
        for (const [key, values] of Object.entries(details)) {
          flat[key] = values[0] ?? ''
        }
      }
      flat['_'] = flat['_'] ?? apiError.message
      setFormErrors(flat)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { canonical_name: string; normalized_name: string; description?: string | null; status?: 'active' | 'inactive' } }) =>
      ingredientService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] })
      setEditingId(null)
      setFormErrors({})
    },
    onError: (caughtError, variables) => {
      const apiError = toApiError(caughtError)
      const details = apiError.details
      const flat: Record<string, string> = {}
      if (details) {
        for (const [key, values] of Object.entries(details)) {
          flat[key] = values[0] ?? ''
        }
      }
      flat['_'] = flat['_'] ?? apiError.message
      setFormErrors(flat)
      setEditingId(variables.id)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => ingredientService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] })
      setDeleteTarget(null)
    },
    onError: (caughtError) => {
      const apiError = toApiError(caughtError)
      setFormErrors({ _: apiError.message })
    },
  })

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const formData = new FormData(form)
    const canonicalName = formData.get('canonical_name') as string
    const normalizedName = formData.get('normalized_name') as string
    const description = formData.get('description') as string | null
    const status = formData.get('status') as 'active' | 'inactive' | null

    setFormErrors({})
    createMutation.mutate({
      canonical_name: canonicalName,
      normalized_name: normalizedName,
      description: description || undefined,
      status: status || 'active',
    })
  }

  const handleSave = (
    id: number,
    data: { canonical_name: string; normalized_name: string; description?: string | null; status?: string },
  ) => {
    setFormErrors({})
    updateMutation.mutate({
      id,
      payload: {
        canonical_name: data.canonical_name,
        normalized_name: data.normalized_name,
        description: data.description,
        status: data.status as 'active' | 'inactive' | undefined,
      },
    })
  }

  const handleDelete = () => {
    if (deleteTarget?.id) {
      deleteMutation.mutate(deleteTarget.id)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading ingredients..." />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Failed to load ingredients.</p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </Card>
    )
  }

  const ingredients = data?.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Ingredients</h1>
          <p className="mt-0.5 text-sm text-muted">
            Manage the canonical ingredient taxonomy.
          </p>
        </div>

        <Button
          onClick={() => setEditingId(null)}
          variant="secondary"
          disabled={editingId !== null}
        >
          Add Ingredient
        </Button>
      </div>

      {formErrors._ && (
        <Card className="border-destructive">
          <p className="text-sm text-destructive">{formErrors._}</p>
        </Card>
      )}

      <div className="relative w-full sm:w-96">
        <Input
          label="Search ingredients"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search..."
        />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border">
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Name
                </th>
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Normalized
                </th>
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Status
                </th>
                <th className="pb-3 text-right text-sm font-medium text-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {ingredients.map((ingredient) => (
                <IngredientRow
                  key={ingredient.id}
                  ingredient={ingredient}
                  isEditing={editingId === ingredient.id}
                  onEdit={setEditingId}
                  onSave={handleSave}
                  onCancel={() => setEditingId(null)}
                  onDelete={(id, name) => setDeleteTarget({ id, name })}
                  formErrors={formErrors}
                />
              ))}
              {ingredients.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted">
                    No ingredients found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {editingId === null && (
        <Card>
          <form onSubmit={handleCreate}>
            <h3 className="font-medium text-foreground mb-4">
              Add New Ingredient
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <Input
                label="Canonical name"
                name="canonical_name"
                placeholder="e.g. Coconut milk"
                error={formErrors.canonical_name}
                required
              />
              <Input
                label="Normalized name"
                name="normalized_name"
                placeholder="e.g. coconut milk"
                error={formErrors.normalized_name}
                required
              />
              <Input
                label="Description"
                name="description"
                placeholder="Optional description"
              />
              <select
                name="status"
                className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-4 flex gap-2">
              <Button type="submit" variant="secondary">
                Create Ingredient
              </Button>
              <Button type="button" variant="ghost" onClick={() => setFormErrors({})}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Ingredient"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This cannot be undone if the ingredient is used by recipes.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        confirmVariant="danger"
      />
    </div>
  )
}
