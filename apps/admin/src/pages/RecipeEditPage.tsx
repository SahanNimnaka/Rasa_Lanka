import { useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { recipeService } from '../services'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import type { RecipeFormInput } from '../types/admin'
import { PUBLICATION_STATUS_OPTIONS, QUANTITY_KIND_OPTIONS } from '../types/admin'

const DEFAULT_INGREDIENT: RecipeFormInput['ingredients'][number] = {
  ingredient_id: null,
  source_order: 1,
  source_ingredient_name: '',
  source_ingredient_category: null,
  source_is_main_ingredient: false,
  original_quantity_text: null,
  original_unit_text: null,
  quantity_kind: 'unspecified',
  quantity_value: null,
  quantity_upper_bound: null,
  parsed_unit_id: null,
  preparation_note: null,
  source_required_label: null,
  source_notes: null,
}

export function RecipeEditPage() {
  const { id } = useParams<{ id: string }>()
  const recipeId = parseInt(id!, 10)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [openDeleteDialog, setOpenDeleteDialog] = useState<{ index: number } | null>(null)

  const { data: recipeData, isLoading: recipeLoading, error: recipeError } = useQuery({
    queryKey: ['recipe', recipeId],
    queryFn: () => recipeService.get(recipeId),
    enabled: !!recipeId,
  })

  const recipe = recipeData?.data

  const [sourceTitle, setSourceTitle] = useState(recipe?.source_title ?? '')
  const [sourceCategoryLabel, setSourceCategoryLabel] = useState(recipe?.source_category_label ?? '')
  const [categoryId, setCategoryId] = useState<number | null>(recipe?.category?.id ?? null)
  const [displayTitle, setDisplayTitle] = useState(recipe?.display_title ?? '')
  const [originLabel, setOriginLabel] = useState(recipe?.origin_label ?? '')
  const [sourceDescription, setSourceDescription] = useState('')
  const [displayDescription, setDisplayDescription] = useState('')
  const [baseServings, setBaseServings] = useState<number | null>(recipe?.base_servings ?? null)
  const [yieldBasis, setYieldBasis] = useState<string | null>(recipe?.yield_basis ?? null)
  const [validationStatus, setValidationStatus] = useState<string | null>(recipe?.validation_status ?? null)
  const [publicationStatus, setPublicationStatus] = useState<string | null>(recipe?.publication_status ?? null)
  const [ingredients, setIngredients] = useState<RecipeFormInput['ingredients']>(
    recipe?.ingredients.map((ing) => ({
      ingredient_id: ing.ingredient_id,
      source_order: ing.source_order,
      source_ingredient_name: ing.source_ingredient_name,
      source_ingredient_category: ing.source_ingredient_category,
      source_is_main_ingredient: ing.source_is_main_ingredient ?? undefined,
      original_quantity_text: ing.original_quantity_text,
      original_unit_text: ing.original_unit_text,
      quantity_kind: ing.quantity_kind,
      quantity_value: ing.quantity_value,
      quantity_upper_bound: ing.quantity_upper_bound,
      parsed_unit_id: ing.parsed_unit?.id ?? null,
      preparation_note: ing.preparation_note,
      source_required_label: ing.source_required_label,
      source_notes: ing.source_notes,
    })) ?? [DEFAULT_INGREDIENT],
  )

  const updateMutation = useMutation({
    mutationFn: (payload: RecipeFormInput) => recipeService.update(recipeId, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId] })
      navigate(`/recipes/${data.data.id}`)
    },
  })

  const addIngredient = useCallback(() => {
    setIngredients((prev) => [
      ...prev,
      { ...DEFAULT_INGREDIENT, source_order: prev.length + 1 },
    ])
  }, [])

  const updateIngredient = useCallback((index: number, field: keyof RecipeFormInput['ingredients'][number], value: unknown) => {
    setIngredients((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }, [])

  const removeIngredient = useCallback((index: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== index))
    setOpenDeleteDialog(null)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setIsLoading(true)

    try {
      const payload: RecipeFormInput = {
        source_title: sourceTitle,
        source_category_label: sourceCategoryLabel,
        category_id: categoryId!,
        display_title: displayTitle || undefined,
        origin_label: originLabel || undefined,
        source_description: sourceDescription || undefined,
        display_description: displayDescription || undefined,
        base_servings: baseServings,
        yield_basis: yieldBasis,
        validation_status: validationStatus,
        publication_status: publicationStatus,
        ingredients: ingredients.map((ing, idx) => ({
          ...ing,
          source_order: ing.source_order ?? idx + 1,
        })),
      }

      await updateMutation.mutateAsync(payload)
    } catch (err: any) {
      if (err?.errors) {
        setErrors(err.errors)
      } else {
        setErrors({ _form: err?.message || 'Failed to update recipe.' })
      }
    } finally {
      setIsLoading(false)
    }
  }

  if (recipeLoading || (!recipe && !recipeError)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading recipe..." />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Saving changes..." />
      </div>
    )
  }

  if (recipeError || !recipe) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Recipe not found.</p>
        <Button variant="secondary" onClick={() => navigate('/recipes')}>
          Back to Recipes
        </Button>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Edit Recipe</h1>
          <p className="text-muted">Update recipe details and ingredients</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate(`/recipes/${recipe.id}`)}>
            View
          </Button>
          <Button variant="secondary" onClick={() => navigate('/recipes')}>
            Back to List
          </Button>
        </div>
      </div>

      {errors._form && (
        <div className="p-3 rounded-control bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          {errors._form}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Recipe Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Source Title *"
              value={sourceTitle}
              onChange={(e) => setSourceTitle(e.target.value)}
              error={errors.source_title}
              required
            />
            <Input
              label="Source Category Label *"
              value={sourceCategoryLabel}
              onChange={(e) => setSourceCategoryLabel(e.target.value)}
              error={errors.source_category_label}
              required
            />
            <Input
              label="Category ID *"
              type="number"
              value={categoryId ?? ''}
              onChange={(e) => setCategoryId(parseInt(e.target.value) || null)}
              error={errors.category_id}
              required
            />
            <Input
              label="Display Title"
              value={displayTitle}
              onChange={(e) => setDisplayTitle(e.target.value)}
              error={errors.display_title}
            />
            <Input
              label="Origin Label"
              value={originLabel}
              onChange={(e) => setOriginLabel(e.target.value)}
              error={errors.origin_label}
            />
            <Input
              label="Base Servings"
              type="number"
              value={baseServings ?? ''}
              onChange={(e) => setBaseServings(parseFloat(e.target.value) || null)}
              error={errors.base_servings}
            />
              <select
              value={yieldBasis ?? ''}
              onChange={(e) => setYieldBasis(e.target.value || null)}
              className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Yield Basis</option>
              <option value="unknown">Unknown</option>
              <option value="source_stated">Source Stated</option>
              <option value="assumed">Assumed</option>
              <option value="interpreted">Interpreted</option>
              <option value="conflicting">Conflicting</option>
            </select>
              <select
              value={validationStatus ?? ''}
              onChange={(e) => setValidationStatus(e.target.value || null)}
              className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Validation Status</option>
              <option value="unreviewed">Unreviewed</option>
              <option value="in_review">In Review</option>
              <option value="validated">Validated</option>
              <option value="changes_requested">Changes Requested</option>
              <option value="rejected">Rejected</option>
            </select>
              <select
              value={publicationStatus ?? ''}
              onChange={(e) => setPublicationStatus(e.target.value || null)}
              className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Publication Status</option>
              {PUBLICATION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <Input
            label="Source Description"
            value={sourceDescription}
            onChange={(e) => setSourceDescription(e.target.value)}
            error={errors.source_description}
          />
          <Input
            label="Display Description"
            value={displayDescription}
            onChange={(e) => setDisplayDescription(e.target.value)}
            error={errors.display_description}
          />
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Ingredients</h2>
          <p className="text-muted text-sm mb-4">
            Manage ingredients with quantities. Original quantity wording is preserved exactly as entered.
          </p>
          <div className="space-y-3">
            {ingredients.map((ingredient, index) => (
              <div key={index} className="border border-light-border rounded-control p-4 bg-background">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-medium text-muted">Ingredient {index + 1}</span>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setOpenDeleteDialog({ index })}
                  >
                    Remove
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Ingredient Name"
                    value={ingredient.source_ingredient_name ?? ''}
                    onChange={(e) => updateIngredient(index, 'source_ingredient_name', e.target.value)}
                  />
                  <Input
                    label="Ingredient ID"
                    type="number"
                    value={ingredient.ingredient_id ?? ''}
                    onChange={(e) => updateIngredient(index, 'ingredient_id', parseInt(e.target.value) || null)}
                  />
                  <Input
                    label="Original Quantity Text"
                    value={ingredient.original_quantity_text ?? ''}
                    onChange={(e) => updateIngredient(index, 'original_quantity_text', e.target.value)}
                  />
                  <Input
                    label="Original Unit Text"
                    value={ingredient.original_unit_text ?? ''}
                    onChange={(e) => updateIngredient(index, 'original_unit_text', e.target.value)}
                  />
                  <select
                    value={ingredient.quantity_kind ?? ''}
                    onChange={(e) => updateIngredient(index, 'quantity_kind', e.target.value)}
                    className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Quantity Kind</option>
                    {QUANTITY_KIND_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <Input
                    label="Quantity Value"
                    type="number"
                    value={ingredient.quantity_value ?? ''}
                    onChange={(e) => updateIngredient(index, 'quantity_value', parseFloat(e.target.value) || null)}
                  />
                  <Input
                    label="Quantity Upper Bound"
                    type="number"
                    value={ingredient.quantity_upper_bound ?? ''}
                    onChange={(e) => updateIngredient(index, 'quantity_upper_bound', parseFloat(e.target.value) || null)}
                  />
                </div>
                <Input
                  label="Preparation Note"
                  value={ingredient.preparation_note ?? ''}
                  onChange={(e) => updateIngredient(index, 'preparation_note', e.target.value)}
                />
                <Input
                  label="Source Notes"
                  value={ingredient.source_notes ?? ''}
                  onChange={(e) => updateIngredient(index, 'source_notes', e.target.value)}
                />
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={addIngredient}>
              + Add Ingredient
            </Button>
          </div>
        </Card>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" type="button" onClick={() => navigate(`/recipes/${recipe.id}`)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={updateMutation.isPending}
            className="w-auto"
          >
            {updateMutation.isPending ? 'Updating...' : 'Save Changes'}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={!!openDeleteDialog}
        onClose={() => setOpenDeleteDialog(null)}
        onConfirm={() => {
          if (openDeleteDialog !== null) {
            removeIngredient(openDeleteDialog.index)
          }
        }}
        title="Remove Ingredient"
        description="Are you sure you want to remove this ingredient?"
        confirmLabel="Remove"
        cancelLabel="Cancel"
        confirmVariant="danger"
      />
    </div>
  )
}
