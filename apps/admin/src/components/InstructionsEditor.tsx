import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { instructionService } from '../services/management'
import { toFormErrors } from '../services/api'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import type { RecipeInstruction } from '../types/admin'

const PARKING_ORDER = 32767

/** Cooking steps of a saved recipe: every change is saved straight away. */
export function InstructionsEditor({ recipeId, instructions }: { recipeId: number; instructions: RecipeInstruction[] }) {
  const queryClient = useQueryClient()
  const steps = [...instructions].sort((a, b) => a.source_order - b.source_order)
  const [newText, setNewText] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editText, setEditText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['recipe', recipeId] })
  const fail = (err: unknown) => setError(Object.values(toFormErrors(err, 'Could not save the step.'))[0])

  const add = useMutation({
    mutationFn: () =>
      instructionService.create(recipeId, {
        source_order: (steps.at(-1)?.source_order ?? 0) + 1,
        source_text: newText.trim(),
      }),
    onSuccess: async () => {
      setNewText('')
      setError(null)
      await refresh()
    },
    onError: fail,
  })

  const save = useMutation({
    mutationFn: (id: number) => instructionService.update(recipeId, id, { source_text: editText.trim(), display_text: null }),
    onSuccess: async () => {
      setEditingId(null)
      setError(null)
      await refresh()
    },
    onError: fail,
  })

  const remove = useMutation({
    mutationFn: (id: number) => instructionService.remove(recipeId, id),
    onSuccess: refresh,
    onError: fail,
  })

  // Step numbers are unique per recipe, so swap through a free number.
  const move = useMutation({
    mutationFn: async ({ a, b }: { a: RecipeInstruction; b: RecipeInstruction }) => {
      await instructionService.update(recipeId, a.id, { source_order: PARKING_ORDER })
      await instructionService.update(recipeId, b.id, { source_order: a.source_order })
      await instructionService.update(recipeId, a.id, { source_order: b.source_order })
    },
    onSettled: refresh,
    onError: fail,
  })

  const busy = add.isPending || save.isPending || remove.isPending || move.isPending

  return (
    <Card>
      <h2 className="mb-1 text-lg font-bold text-foreground">Cooking steps</h2>
      <p className="mb-4 text-sm text-muted">Changes to steps are saved immediately.</p>
      {error && <p className="mb-3 rounded-control bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <ol className="space-y-2">
        {steps.map((step, index) => (
          <li className="flex items-start gap-3 rounded-control border border-light-border p-3" key={step.id}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-terracotta text-sm font-semibold text-white">
              {index + 1}
            </span>
            {editingId === step.id ? (
              <div className="flex-1">
                <textarea
                  aria-label={`Step ${index + 1} text`}
                  className="min-h-20 w-full rounded-control border border-input p-2 text-sm"
                  onChange={(e) => setEditText(e.target.value)}
                  value={editText}
                />
                <div className="mt-2 flex gap-2">
                  <Button disabled={busy || !editText.trim()} onClick={() => save.mutate(step.id)} size="sm">
                    <Check className="h-4 w-4" /> Save step
                  </Button>
                  <Button onClick={() => setEditingId(null)} size="sm" variant="ghost">
                    <X className="h-4 w-4" /> Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <p className="flex-1 whitespace-pre-line text-sm text-foreground">{step.display_text || step.source_text}</p>
            )}
            {editingId !== step.id && (
              <div className="flex shrink-0 gap-1">
                <Button aria-label={`Move step ${index + 1} up`} disabled={busy || index === 0} onClick={() => move.mutate({ a: step, b: steps[index - 1] })} size="sm" variant="ghost">
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button aria-label={`Move step ${index + 1} down`} disabled={busy || index === steps.length - 1} onClick={() => move.mutate({ a: step, b: steps[index + 1] })} size="sm" variant="ghost">
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  aria-label={`Edit step ${index + 1}`}
                  disabled={busy}
                  onClick={() => {
                    setEditingId(step.id)
                    setEditText(step.display_text || step.source_text)
                  }}
                  size="sm"
                  variant="ghost"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button aria-label={`Delete step ${index + 1}`} disabled={busy} onClick={() => remove.mutate(step.id)} size="sm" variant="ghost">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            )}
          </li>
        ))}
        {steps.length === 0 && <p className="text-sm text-muted">No steps yet.</p>}
      </ol>
      <div className="mt-4">
        <textarea
          aria-label="New step"
          className="min-h-20 w-full rounded-control border border-input p-2 text-sm"
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Describe the next step, e.g. Heat oil and temper mustard seeds and curry leaves."
          value={newText}
        />
        <Button className="mt-2" disabled={busy || !newText.trim()} onClick={() => add.mutate()} size="sm">
          <Plus className="h-4 w-4" /> Add step
        </Button>
      </div>
    </Card>
  )
}

/** Steps typed before a recipe exists; they are saved after the recipe is created. */
export function DraftStepsEditor({ steps, onChange }: { steps: string[]; onChange: (steps: string[]) => void }) {
  return (
    <Card>
      <h2 className="mb-1 text-lg font-bold text-foreground">Cooking steps</h2>
      <p className="mb-4 text-sm text-muted">One box per step, in order.</p>
      <ol className="space-y-2">
        {steps.map((text, index) => (
          // Steps have no ids until saved; their position is their identity.
          // eslint-disable-next-line react-x/no-array-index-key
          <li className="flex items-start gap-3" key={index}>
            <span className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-terracotta text-sm font-semibold text-white">
              {index + 1}
            </span>
            <textarea
              aria-label={`Step ${index + 1}`}
              className="min-h-16 flex-1 rounded-control border border-input p-2 text-sm"
              onChange={(e) => onChange(steps.map((s, i) => (i === index ? e.target.value : s)))}
              value={text}
            />
            <Button aria-label={`Remove step ${index + 1}`} onClick={() => onChange(steps.filter((_, i) => i !== index))} size="sm" variant="ghost">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </li>
        ))}
      </ol>
      <Button className="mt-3" onClick={() => onChange([...steps, ''])} size="sm" variant="secondary">
        <Plus className="h-4 w-4" /> Add step
      </Button>
    </Card>
  )
}
