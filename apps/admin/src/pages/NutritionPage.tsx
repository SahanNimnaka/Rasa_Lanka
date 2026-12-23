import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { nutritionService } from '../services/management'
import { toFormErrors } from '../services/api'
import { useAuth } from '../context/authContext'
import { Badge, type BadgeTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Input } from '../components/ui/Input'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { Select } from '../components/ui/Select'
import { cn } from '../utils/cn'
import { can } from '../utils/permissions'
import { humanize } from '../utils/format'
import { NUTRIENTS, type Confidence, type NutrientKey, type NutritionSubject, type NutritionType } from '../types/management'

interface FormState {
  description: string
  nutrients: Record<NutrientKey, string>
  food_name: string
  source: string
  confidence: '' | Confidence
  salt_not_counted: boolean
  notes: string
}

const CONFIDENCE_TONE: Record<Confidence, BadgeTone> = { high: 'green', medium: 'amber', low: 'red' }

function toForm({ description, nutrition }: NutritionSubject): FormState {
  return {
    description: description ?? '',
    nutrients: Object.fromEntries(
      NUTRIENTS.map(({ key }) => [key, nutrition?.[key]?.toString() ?? '']),
    ) as Record<NutrientKey, string>,
    food_name: nutrition?.food_name ?? '',
    source: nutrition?.source ?? '',
    confidence: nutrition?.confidence ?? '',
    salt_not_counted: nutrition?.salt_not_counted ?? false,
    notes: nutrition?.notes ?? '',
  }
}

export function NutritionPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const canView = { ingredients: can(user, 'ingredients.view'), recipes: can(user, 'recipes.view') }
  const [type, setType] = useState<NutritionType>(canView.ingredients ? 'ingredients' : 'recipes')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'' | 'yes' | 'no'>('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<NutritionSubject | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<NutritionSubject | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const canEdit = can(user, `${type}.update`)
  const basis = type === 'ingredients' ? 'per 100 g' : 'per serving'

  const { data, isLoading, error } = useQuery({
    queryKey: ['nutrition', type, search, filter, page],
    queryFn: () =>
      nutritionService.list(type, {
        search: search || undefined,
        has_nutrition: filter || undefined,
        page,
        per_page: 20,
      }),
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['nutrition'] })
    // The description is also shown on these pages.
    void queryClient.invalidateQueries({ queryKey: [type] })
  }

  const save = useMutation({
    mutationFn: ({ target, values }: { target: NutritionSubject; values: FormState }) =>
      nutritionService.save(type, target.id, {
        ...Object.fromEntries(
          NUTRIENTS.map(({ key }) => {
            const value = values.nutrients[key].trim()
            return [key, value === '' ? null : Number(value)]
          }),
        ),
        description: values.description.trim() || null,
        food_name: values.food_name.trim() || null,
        source: values.source.trim() || null,
        confidence: values.confidence || null,
        salt_not_counted: values.salt_not_counted,
        notes: values.notes.trim() || null,
      }),
    onSuccess: (_, { target }) => {
      setNotice(`${target.name}: ${target.nutrition ? 'nutrition updated' : 'nutrition added'}.`)
      setEditing(null)
      refresh()
    },
    onError: (err) => setErrors(toFormErrors(err, 'Could not save the nutrition values.')),
  })

  const remove = useMutation({
    mutationFn: (target: NutritionSubject) => nutritionService.remove(type, target.id),
    onSuccess: (_, target) => {
      setNotice(`${target.name}: nutrition deleted.`)
      refresh()
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Could not delete.'))[0]),
  })

  const open = (target: NutritionSubject) => {
    setErrors({})
    setForm(toForm(target))
    setEditing(target)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (editing && form) save.mutate({ target: editing, values: form })
  }

  return (
    <div>
      <PageHeader
        subtitle="Short descriptions and nutrition values shown on the website and mobile app"
        title="Nutrition"
      />
      {notice && (
        <div className="mb-4 rounded-control border border-light-border bg-accent px-4 py-2 text-sm" role="status">
          {notice}
        </div>
      )}

      <div className="mb-4 flex gap-2">
        {(['ingredients', 'recipes'] as const)
          .filter((option) => canView[option])
          .map((option) => (
            <button
              aria-pressed={type === option}
              className={cn(
                'rounded-control border px-4 py-2 text-sm font-medium',
                type === option
                  ? 'border-terracotta bg-terracotta text-white'
                  : 'border-light-border bg-white text-foreground hover:bg-accent',
              )}
              key={option}
              onClick={() => {
                setType(option)
                setSearch('')
                setPage(1)
              }}
              type="button"
            >
              {option === 'ingredients' ? 'Ingredients (per 100 g)' : 'Recipes (per serving)'}
            </button>
          ))}
      </div>

      <Card className="mb-4 grid gap-x-4 sm:grid-cols-[1fr_220px]">
        <Input
          aria-label="Search"
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder={`Search ${type}`}
          value={search}
        />
        <Select
          aria-label="Show"
          onChange={(e) => {
            setFilter(e.target.value as typeof filter)
            setPage(1)
          }}
          options={[
            { value: '', label: `All ${type}` },
            { value: 'yes', label: 'With nutrition' },
            { value: 'no', label: 'Missing nutrition' },
          ]}
          value={filter}
        />
      </Card>

      <Card className="overflow-x-auto p-0 sm:p-0">
        {isLoading ? (
          <div className="py-12">
            <LoadingIndicator label="Loading nutrition..." />
          </div>
        ) : error ? (
          <p className="p-6 text-destructive">Could not load nutrition.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-light-border bg-accent/60 text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Energy</th>
                <th className="px-4 py-3 text-right">Protein</th>
                <th className="px-4 py-3 text-right">Carbs</th>
                <th className="px-4 py-3 text-right">Fat</th>
                {type === 'recipes' && <th className="px-4 py-3">Confidence</th>}
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((row) => (
                <tr className="border-b border-light-border last:border-0 hover:bg-accent/40" key={row.id}>
                  <td className="min-w-56 px-4 py-3 font-medium text-foreground">{row.name}</td>
                  <td className="max-w-60 truncate px-4 py-3 text-muted">{row.description || '—'}</td>
                  {row.nutrition ? (
                    <>
                      <td className="px-4 py-3 text-right whitespace-nowrap">{Math.round(row.nutrition.energy_kcal)} kcal</td>
                      {(['protein_g', 'carbohydrate_g', 'fat_g'] as const).map((key) => (
                        <td className="px-4 py-3 text-right whitespace-nowrap" key={key}>
                          {row.nutrition![key] === null ? '—' : `${row.nutrition![key]!.toFixed(1)} g`}
                        </td>
                      ))}
                    </>
                  ) : (
                    <td className="px-4 py-3 text-right text-muted" colSpan={4}>
                      No nutrition yet
                    </td>
                  )}
                  {type === 'recipes' && (
                    <td className="px-4 py-3">
                      {row.nutrition?.confidence ? (
                        <Badge tone={CONFIDENCE_TONE[row.nutrition.confidence]}>{humanize(row.nutrition.confidence)}</Badge>
                      ) : (
                        '—'
                      )}
                    </td>
                  )}
                  <td className="px-4 py-3">
                    {canEdit && (
                      <div className="flex justify-end gap-1">
                        <Button
                          aria-label={`${row.nutrition ? 'Edit' : 'Add'} nutrition for ${row.name}`}
                          onClick={() => open(row)}
                          size="sm"
                          variant="ghost"
                        >
                          {row.nutrition ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        </Button>
                        {row.nutrition && (
                          <Button
                            aria-label={`Delete nutrition for ${row.name}`}
                            onClick={() => setDeleting(row)}
                            size="sm"
                            variant="ghost"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {data?.data.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-muted" colSpan={type === 'recipes' ? 8 : 7}>
                    Nothing found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </Card>
      <Pagination onPage={setPage} pagination={data?.pagination} />

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={`${editing?.nutrition ? 'Edit' : 'Add'} nutrition: ${editing?.name ?? ''}`}
        wide
      >
        {form && (
          <form noValidate onSubmit={submit}>
            <label className="mb-1 block text-sm font-medium" htmlFor="nutrition-description">
              Short description
            </label>
            <textarea
              className="w-full rounded-control border border-input bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              id="nutrition-description"
              maxLength={2000}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              value={form.description}
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
            {type === 'recipes' && (
              <p className="mt-1 text-xs text-muted">Leave empty to use the description from the original recipe.</p>
            )}

            <p className="mt-4 mb-2 text-sm font-semibold">Values {basis}</p>
            <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
              {NUTRIENTS.map(({ key, label, unit }) => (
                <Input
                  error={errors[key]}
                  id={`nutrition-${key}`}
                  inputMode="decimal"
                  key={key}
                  label={`${label} (${unit})${key === 'energy_kcal' ? ' *' : ''}`}
                  min={0}
                  onChange={(e) => setForm({ ...form, nutrients: { ...form.nutrients, [key]: e.target.value } })}
                  step="any"
                  type="number"
                  value={form.nutrients[key]}
                />
              ))}
            </div>

            <div className="grid gap-x-4 sm:grid-cols-2">
              {type === 'ingredients' ? (
                <Input
                  error={errors.food_name}
                  label="Food measured"
                  onChange={(e) => setForm({ ...form, food_name: e.target.value })}
                  placeholder="e.g. Brinjal, raw"
                  value={form.food_name}
                />
              ) : (
                <Select
                  error={errors.confidence}
                  label="Confidence"
                  onChange={(e) => setForm({ ...form, confidence: e.target.value as FormState['confidence'] })}
                  options={[
                    { value: '', label: 'Not set' },
                    { value: 'high', label: 'High' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'low', label: 'Low (shown as a rough estimate)' },
                  ]}
                  value={form.confidence}
                />
              )}
              <Input
                error={errors.source}
                label="Source"
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                placeholder="e.g. IFCT 2017 (D031)"
                value={form.source}
              />
            </div>
            {type === 'recipes' && (
              <label className="mb-4 flex items-center gap-2 text-sm">
                <input
                  checked={form.salt_not_counted}
                  onChange={(e) => setForm({ ...form, salt_not_counted: e.target.checked })}
                  type="checkbox"
                />
                Salt added to taste is not counted
              </label>
            )}
            <Input
              error={errors.notes}
              label="Notes (admins only)"
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              value={form.notes}
            />

            {errors._form && <p className="mb-4 text-sm text-destructive">{errors._form}</p>}
            <div className="flex justify-end gap-2">
              <Button onClick={() => setEditing(null)} type="button" variant="ghost">
                Cancel
              </Button>
              <Button disabled={save.isPending} type="submit">
                {save.isPending ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        confirmLabel="Delete"
        description={`Delete the nutrition values of ${deleting?.name ?? 'this item'}? Its description is kept.`}
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
        title="Delete nutrition?"
      />
    </div>
  )
}
